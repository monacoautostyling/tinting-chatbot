// server.js - Monaco Auto Styling AI Chat Backend
// Make sure to set your OpenAI API key as an environment variable: OPENAI_API_KEY

import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import OpenAI from 'openai';

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Placeholder price data (you can replace with your real calculator later)
const PRICE_DATA = {
  base: {
    "all_around_with_windshield": 299,
    "all_around_no_windshield": 249,
    "windshield": 40,
    "front_doors": 89,
    "rear_doors": 89,
    "rear_window": 69,
    "back_glass": 69,
    "roof": 79,
    "sunroof": 59,
    "truck_back_window": 69
  },
  vehicleMultipliers: {
    "sedan": 1.0,
    "coupe": 0.95,
    "suv": 1.15,
    "truck": 1.1,
    "van": 1.2
  },
  discounts: {
    geoshield: 0.10,
    tintx_carbon: 0.15,
    tintx_ceramic: 0.20
  },
  taxRate: 0.06
};

// Utility function to calculate price
function calculatePrice({ vehicle, servicesArray, filmKey, applyTax }) {
  const multiplier = PRICE_DATA.vehicleMultipliers[vehicle] || 1;
  let subtotal = 0;
  servicesArray.forEach(sid => { subtotal += (PRICE_DATA.base[sid] || 0) * multiplier; });
  const discountRate = PRICE_DATA.discounts[filmKey] || 0;
  const discountAmount = subtotal * discountRate;
  const afterDiscount = subtotal - discountAmount;
  const taxAmount = applyTax ? afterDiscount * PRICE_DATA.taxRate : 0;
  const total = afterDiscount + taxAmount;
  return { subtotal, discountAmount, afterDiscount, taxAmount, total };
}

// API endpoint: receive chat messages
app.post('/chat', async (req, res) => {
  const { message, vehicle, services, filmKey, applyTax } = req.body;

  try {
    // 1️⃣ Ask OpenAI to interpret message
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are an assistant for Monaco Auto Styling. 
          Use the price calculator rules: ${JSON.stringify(PRICE_DATA)}. 
          Ask the user for missing info like vehicle type or services if needed.`
        },
        { role: "user", content: message }
      ],
      temperature: 0.2,
      max_tokens: 300
    });

    let aiReply = response.choices[0].message.content;

    // 2️⃣ If vehicle & services are provided, calculate price
    if (vehicle && services && services.length > 0 && filmKey) {
      const price = calculatePrice({ vehicle, servicesArray: services, filmKey, applyTax });
      aiReply += `\n\n💰 Estimated Price: $${price.total.toFixed(2)}`;
    }

    res.json({ reply: aiReply });
  } catch (err) {
    console.error(err);
    res.status(500).json({ reply: "Sorry, something went wrong on our side." });
  }
});

// Start server
app.listen(port, () => {
  console.log(`Monaco AI chat backend running at http://localhost:${port}`);
});