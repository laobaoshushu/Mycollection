// 订单截图文本解析模块
window.OrdersParse = {
  parse(raw) {
    const text = String(raw || '').replace(/\r/g, '');
    let platform = '其他';
    if (/京东|JD/i.test(text)) platform = '京东';
    else if (/淘宝|天猫/.test(text)) platform = '淘宝';
    else if (/拼多多/.test(text)) platform = '拼多多';
    else if (/抖音/.test(text)) platform = '抖音';
    const orderNo = (text.match(/订单(?:号|编号)[：:\s]*([A-Za-z0-9]{12,24})/) || text.match(/\b(\d{18,20})\b/) || [])[1] || '';
    const expressNo = (text.match(/(?:运单|快递)号?[：:\s]*([A-Za-z0-9]{10,20})/) || [])[1] || '';
    const pickup = (text.match(/取件码[：:\s]*([A-Za-z0-9\-]{4,12})/) || [])[1] || '';
    return { platform, orderNo, expressNo, pickup };
  }
};
