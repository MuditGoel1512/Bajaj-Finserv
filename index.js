require('dotenv').config()
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');


const app = express();
const PORT = process.env.PORT || 3000;
const officialEmail = process.env.OFFICIAL_EMAIL;
app.set('json spaces', 0);

app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

function generateFibonacci(n) {
  if (n <= 0) return [];
  if (n === 1) return [0];
  
  const fib = [0, 1];
  for (let i = 2; i < n; i++) {
    fib.push(fib[i - 1] + fib[i - 2]);
  }
  return fib.slice(0, n);
}

function isPrime(num) {
  if (num <= 1) return false;
  if (num <= 3) return true;
  if (num % 2 === 0 || num % 3 === 0) return false;
  
  for (let i = 5; i * i <= num; i += 6) {
    if (num % i === 0 || num % (i + 2) === 0) return false;
  }
  return true;
}

function filterPrimes(arr) {
  return arr.filter(num => isPrime(num)).sort((a, b) => a - b);
}

function gcd(a, b) {
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return Math.abs(a);
}

function calculateHCF(arr) {
  if (arr.length === 0) return 0;
  return arr.reduce((hcf, num) => gcd(hcf, num));
}

function lcm(a, b) {
  return Math.abs(a * b) / gcd(a, b);
}

function calculateLCM(arr) {
  if (arr.length === 0) return 0;
  return arr.reduce((lcmVal, num) => lcm(lcmVal, num));
}

app.get('/health', (req, res) => {
  res.status(200).json({
    is_success: true,
    official_email: officialEmail
  });
});

app.post('/bfhl', async (req, res) => {
  try {
    const body = req.body;
    const validKeys = ['fibonacci', 'prime', 'lcm', 'hcf', 'AI'];
    const requestKeys = Object.keys(body).filter(key => validKeys.includes(key));

    if (requestKeys.length === 0) {
      return res.status(400).json({
        is_success: false,
        official_email: officialEmail,
        error: 'Request must contain one of: fibonacci, prime, lcm, hcf, AI'
      });
    }

    if (requestKeys.length > 1) {
      return res.status(400).json({
        is_success: false,
        official_email: officialEmail,
        error: 'Request must contain exactly one operation'
      });
    }

    const operation = requestKeys[0];
    const operationValue = body[operation];

    if (operation === 'fibonacci') {
      if (typeof operationValue !== 'number' || operationValue < 0) {
        return res.status(400).json({
          is_success: false,
          official_email: officialEmail,
          error: 'fibonacci must be a non-negative integer'
        });
      }

      const result = generateFibonacci(operationValue);
      return res.status(200).json({
        is_success: true,
        official_email: officialEmail,
        data: result
      });
    }

    if (operation === 'prime') {
      if (!Array.isArray(operationValue)) {
        return res.status(400).json({
          is_success: false,
          official_email: officialEmail,
          error: 'prime must be an array of integers'
        });
      }

      const result = filterPrimes(operationValue);
      return res.status(200).json({
        is_success: true,
        official_email: officialEmail,
        data: result
      });
    }

    if (operation === 'lcm') {
      if (!Array.isArray(operationValue) || operationValue.length === 0) {
        return res.status(400).json({
          is_success: false,
          official_email: officialEmail,
          error: 'lcm must be a non-empty array of integers'
        });
      }

      const result = calculateLCM(operationValue);
      return res.status(200).json({
        is_success: true,
        official_email: officialEmail,
        data: result
      });
    }

    if (operation === 'hcf') {
      if (!Array.isArray(operationValue) || operationValue.length === 0) {
        return res.status(400).json({
          is_success: false,
          official_email: officialEmail,
          error: 'hcf must be a non-empty array of integers'
        });
      }

      const result = calculateHCF(operationValue);
      return res.status(200).json({
        is_success: true,
        official_email: officialEmail,
        data: result
      });
    }

    if (operation === 'AI') {
      if (typeof operationValue !== 'string' || operationValue.trim().length === 0) {
        return res.status(400).json({
          is_success: false,
          official_email: officialEmail,
          error: 'AI query must be a non-empty string'
        });
      }

      try {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        const prompt = `Answer the following question in a single word or very short response: ${operationValue}`;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text().trim();
        
        const firstWord = text.split(/\s+/)[0];

        return res.status(200).json({
          is_success: true,
          official_email: officialEmail,
          data: firstWord
        });
      } catch (aiError) {
        console.error('AI API Error:', aiError);
        return res.status(500).json({
          is_success: false,
          official_email: officialEmail,
          error: 'Failed to process AI query',
          details: aiError.message
        });
      }
    }

  } catch (error) {
    console.error('Server Error:', error);
    return res.status(500).json({
      is_success: false,
      official_email: officialEmail,
      error: 'Internal server error',
      details: error.message
    });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    is_success: false,
    official_email: officialEmail,
    error: 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`Health check: GET http://localhost:${PORT}/health`);
  console.log(`Main API: POST http://localhost:${PORT}/bfhl`);
});
