import fetch from 'node-fetch';

async function test() {
  try {
    const res = await fetch('http://localhost:3000/time?tz=Europe/London');
    const t = await res.json();
    console.log('Europe/London:', t);
  } catch (err) {
    console.error('Error:', err);
  }
}

test();