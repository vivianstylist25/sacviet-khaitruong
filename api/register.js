export default async function handler(req, res) {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { name, phone, email, slot, source, note } = req.body;

  if (!name || !phone || !slot) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc' });
  }

  const APP_ID = process.env.LARK_APP_ID;
  const APP_SECRET = process.env.LARK_APP_SECRET;
  const BASE_TOKEN = process.env.LARK_BASE_TOKEN || 'N4oxbwUoZaNCI4sAoN6jnn54pjf';
  const TABLE_ID = process.env.LARK_TABLE_ID || 'tbl0gJpXTGn7HYFu';

  try {
    // Step 1: Get tenant access token
    const tokenRes = await fetch('https://open.larksuite.com/open-apis/auth/v3/tenant_access_token/internal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        app_id: APP_ID,
        app_secret: APP_SECRET
      })
    });
    const tokenData = await tokenRes.json();

    if (tokenData.code !== 0) {
      console.error('Lark token error:', tokenData);
      return res.status(500).json({ error: 'Không thể kết nối Lark' });
    }

    const token = tokenData.tenant_access_token;

    // Step 2: Create record in Lark Base
    // ⚠️ Tên cột phải KHỚP CHÍNH XÁC với tên trong Lark Base
    const recordRes = await fetch(
      `https://open.larksuite.com/open-apis/bitable/v1/apps/${BASE_TOKEN}/tables/${TABLE_ID}/records`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          fields: {
            'Họ tên': name,
            'SĐT': phone,
            'Email': email || '',
            'Khung giờ': slot,
            'Nguồn': source || '',
            'Ghi chú': note || ''
          }
        })
      }
    );

    const recordData = await recordRes.json();

    if (recordData.code !== 0) {
      console.error('Lark record error:', recordData);
      return res.status(500).json({ error: 'Không thể lưu đăng ký: ' + (recordData.msg || '') });
    }

    return res.status(200).json({ success: true, message: 'Đăng ký thành công!' });

  } catch (err) {
    console.error('Server error:', err);
    return res.status(500).json({ error: 'Lỗi server' });
  }
}
