import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { asyncHandler, validate } from '../lib/http.js';
import { askChatbot, isAiEnabled } from '../services/gemini.js';

const router = Router();

// Public and backed by a paid model, so it gets its own tighter budget.
const chatLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'You have sent a lot of messages. Please wait a few minutes and try again.' },
});

const OFFLINE_REPLY =
  'The assistant is unavailable right now. You can call the council on +94 26 223 6234 during office hours (Monday to Friday, 8:30 AM to 4:15 PM), or submit a complaint through the portal and we will route it for you.';

const messageSchema = z.object({
  message: z.string().trim().min(1, 'Type a message').max(500),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      }),
    )
    .max(20)
    .optional()
    .default([]),
});

// POST /api/chatbot/message
router.post(
  '/message',
  chatLimiter,
  asyncHandler(async (req, res) => {
    const data = validate(messageSchema, req.body);

    const reply = await askChatbot(data.message, data.history);

    // A missing key or a Gemini failure returns a usable answer with a phone
    // number rather than an error the citizen cannot act on.
    res.json({ reply: reply || OFFLINE_REPLY, degraded: !reply, aiEnabled: isAiEnabled() });
  }),
);

export default router;
