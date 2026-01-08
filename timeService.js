import fetch from 'node-fetch';

export async function getTimeForTimezone(timezone) {
  const url = `https://timezone.abstractapi.com/v1/current_time/?api_key=a361794b7f724f20a4a2e786f861d8c6&location=${encodeURIComponent(timezone)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`Time API error: ${res.status} ${res.statusText}`);
    err.detail = text;
    throw err;
  }
  const data = await res.json();
  return {
    timezone: data.timezone_location || timezone,
    datetime: data.datetime,
    utc_offset: data.gmt_offset || '',
    abbreviation: data.timezone_abbreviation || '',
    client_ip: ''
  };
}

export async function listTimezones() {
  // This API doesn't have a list endpoint, so return a static list or error
  throw new Error('Timezone list not available with this API');
}
