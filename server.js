import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";
import { getTimeForTimezone, listTimezones } from './timeService.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

const client = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Function to format time to 12-hour
function formatTime12Hour(datetime) {
  const [date, time] = datetime.split(' ');
  const [hour, minute, second] = time.split(':').map(Number);
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 || 12;
  return `${hour12}:${minute.toString().padStart(2, '0')}:${second.toString().padStart(2, '0')} ${period}`;
}

// Chat endpoint
app.post("/chat", async (req, res) => {
  try {
    const messages = req.body.messages;

    // Detect a user command to fetch time and feed it into the system context.
    // Command format (single-line user message): /time <Area/Location>
    const lastUser = [...messages].reverse().find(m => m.role === 'user');
    if (lastUser && typeof lastUser.content === 'string') {
      const text = lastUser.content.trim();
      if (text.toLowerCase().startsWith('/time ')) {
        const tzArg = text.slice(6).trim();
        if (!tzArg) {
          return res.status(400).json({ error: 'Timezone required after /time' });
        }
        try {
          const t = await getTimeForTimezone(tzArg);
          const formattedTime = formatTime12Hour(t.datetime);
          return res.json({ reply: `The current time in ${t.timezone} is ${formattedTime} on ${t.datetime.split(' ')[0]} (UTC${t.utc_offset}).` });
        } catch (err) {
          return res.status(400).json({ error: `Unable to fetch time for '${tzArg}': ${err.message}` });
        }
      } else if (text.toLowerCase().includes('time')) {
        // For questions containing 'time', add system message with current time info
        try {
          const t = await getTimeForTimezone('Asia/Manila');
          const formattedTime = formatTime12Hour(t.datetime);
          messages.unshift({
            role: 'system',
            content: `Current time: ${formattedTime} on ${t.datetime.split(' ')[0]} in Manila, Philippines.`
          });
        } catch (err) {
          // If fetch fails, skip
        }
      }
    }

    const completion = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: messages
    });

    res.json({ reply: completion.choices[0].message.content });

  } catch (error) {
    res.status(500).json({ error: "AI request failed" });
  }
});

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});

// Simple endpoint to fetch time directly
app.get('/time', async (req, res) => {
  const tz = req.query.tz;
  if (!tz) return res.status(400).json({ error: 'Query parameter tz is required, e.g. /time?tz=Europe/London' });
  try {
    const t = await getTimeForTimezone(tz);
    res.json(t);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Endpoint to list available timezones
app.get('/timezones', async (req, res) => {
  try {
    const zones = await listTimezones();
    res.json(zones);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch timezones' });
  }
});