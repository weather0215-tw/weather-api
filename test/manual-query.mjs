const base = process.env.WORKER_BASE_URL || 'http://127.0.0.1:8787';
const url = new URL('/weather/current', base);
url.searchParams.set('city', '臺中市');
url.searchParams.set('district', '北區');

const response = await fetch(url);
console.log(response.status);
console.log(await response.text());
