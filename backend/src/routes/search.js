const express = require('express');
const Anthropic = require('@anthropic-ai/sdk');
const { eq, desc } = require('drizzle-orm');
const db = require('../db');
const { users, searches, creditTransactions } = require('../db/schema');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const CREDIT_COST = 1;

// POST /api/search — run a new search
router.post('/', authMiddleware, async (req, res) => {
  const { location, niche, count = 10, focus = 'all' } = req.body;

  if (!location || !niche)
    return res.status(400).json({ error: 'Location and niche are required' });
  if (count < 1 || count > 20)
    return res.status(400).json({ error: 'Count must be between 1 and 20' });

  // Credit check
  if (req.user.credits < CREDIT_COST)
    return res.status(402).json({ error: 'Insufficient credits', credits: req.user.credits });

  const focusMap = {
    all: 'all available details including phone, email, website, Instagram, Facebook',
    contact: 'phone numbers, emails, and direct contact methods',
    social: 'Instagram and Facebook pages primarily',
    website: 'website URLs and online presence',
  };

  const prompt = `You are a business research assistant. Find ${count} real ${niche} businesses in ${location}.

For each business return ALL fields in JSON:
- name: business name
- address: full street address including city
- phone: phone number with country code if known
- website: full URL or "N/A"
- email: contact email or "N/A"
- instagram: Instagram handle (e.g. @handle) or full URL or "N/A"
- facebook: Facebook page URL or "N/A"
- contact_method: best way to reach them — one of: "Call", "WhatsApp", "Email", "Instagram DM", "Facebook", "Website form", "Walk in"

Focus especially on: ${focusMap[focus] || focusMap.all}.

Return ONLY a valid JSON array. No markdown, no preamble, no explanation. Start with [ end with ].
If a field is unknown use "N/A". Aim for accuracy — only include businesses that actually exist.`;

  try {
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      tools: [{ type: 'web_search_20250305', name: 'web_search' }],
      messages: [{ role: 'user', content: prompt }],
    });

    // Extract text content from response
    let jsonText = '';
    for (const block of message.content) {
      if (block.type === 'text') jsonText += block.text;
    }

    // Parse JSON
    jsonText = jsonText.replace(/```json|```/g, '').trim();
    const start = jsonText.indexOf('[');
    const end = jsonText.lastIndexOf(']');
    if (start === -1 || end === -1) throw new Error('No JSON array in response');
    const results = JSON.parse(jsonText.slice(start, end + 1));

    if (!Array.isArray(results) || results.length === 0)
      throw new Error('Empty results from AI');

    // Deduct credits atomically
    await db.update(users)
      .set({
        credits: req.user.credits - CREDIT_COST,
        totalSearches: req.user.totalSearches + 1,
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.user.id));

    // Save search to history
    const [savedSearch] = await db.insert(searches).values({
      userId: req.user.id,
      location,
      niche,
      count: results.length,
      results,
      creditsCost: CREDIT_COST,
    }).returning();

    // Log credit transaction
    await db.insert(creditTransactions).values({
      userId: req.user.id,
      amount: -CREDIT_COST,
      type: 'search',
      description: `Search: ${count} ${niche} in ${location}`,
    });

    res.json({
      searchId: savedSearch.id,
      results,
      creditsUsed: CREDIT_COST,
      creditsRemaining: req.user.credits - CREDIT_COST,
    });
  } catch (err) {
    console.error('Search error:', err);
    res.status(500).json({ error: 'Search failed. Please try again.' });
  }
});

// GET /api/search/history — get past searches
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const history = await db
      .select({
        id: searches.id,
        location: searches.location,
        niche: searches.niche,
        count: searches.count,
        creditsCost: searches.creditsCost,
        createdAt: searches.createdAt,
      })
      .from(searches)
      .where(eq(searches.userId, req.user.id))
      .orderBy(desc(searches.createdAt))
      .limit(50);

    res.json({ history });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// GET /api/search/:id — get a specific saved search
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [search] = await db
      .select()
      .from(searches)
      .where(eq(searches.id, req.params.id));

    if (!search) return res.status(404).json({ error: 'Search not found' });
    if (search.userId !== req.user.id)
      return res.status(403).json({ error: 'Forbidden' });

    res.json({ search });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch search' });
  }
});

module.exports = router;
