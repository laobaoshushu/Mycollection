// 订单跟踪页主逻辑
(function () {
  const ORDERS_PATH = 'data/orders.json';
  const getRepo = () => localStorage.getItem('ck_repo') || 'laobaoshushu/collection-keeper-v2';
  const getBranch = () => localStorage.getItem('ck_branch') || 'main';
  const getToken = () => localStorage.getItem('ck_token') || '';
  const encB64 = s => btoa(unescape(encodeURIComponent(s)));
  const decB64 = b => decodeURIComponent(escape(atob(b.replace(/\s/g, ''))));
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

  let orders = JSON.parse(localStorage.getItem('ck_orders_v1') || '{"orders":[]}').orders || [];
  function saveLocal() { localStorage.setItem('ck_orders_v1', JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), orders })); }

  function render() {
    $('orderList').innerHTML = orders.length ? orders.map(o => `
      <div class="order-card" data-id="${esc(o.id)}">
        <div class="order-top">
          <strong>${esc(o.itemName)}</strong>
          <span class="badge">${esc(o.status)}</span>
        </div>
        <div class="meta">
          <span>平台：${esc(o.platform)}</span>
          ${o.orderNo ? `<span>订单号：${esc(o.orderNo)}</span>` : ''}
          ${o.expressNo ? `<span>快递：${esc(o.expressCompany || '')} <a href="https://www.kuaidi100.com/chaxun?nu=${encodeURIComponent(o.expressNo)}" target="_blank" onclick="event.stopPropagation()">${esc(o.expressNo)}</a></span>` : ''}
          ${o.pickup ? `<span>取件码：<strong>${esc(o.pickup)}</strong></span>` : ''}
        </div>
      </div>`).join('') : '<div style="color:#646a73;text-align:center;padding:40px;">暂无订单记录</div>';
  }

  function openModal(o = null) {
    $('oId').value = o?.id || ''; $('oItemName').value = o?.itemName || '';
    $('oPlatform').value = o?.platform || '淘宝'; $('oStatus').value = o?.status || '待发货';
    $('oExpressCompany').value = o?.expressCompany || ''; $('oExpressNo').value = o?.expressNo || '';
    $('oOrderNo').value = o?.orderNo || ''; $('oPickup').value = o?.pickup || '';
    $('btnDelOrder').style.visibility = o ? 'visible' : 'hidden';
    $('orderModal').classList.add('open');
  }

  $('btnAddOrder').addEventListener('click', () => openModal(null));
  $('btnCancelOrder').addEventListener('click', () => $('orderModal').classList.remove('open'));
  $('orderList').addEventListener('click', e => {
    const card = e.target.closest('.order-card'); if (!card) return;
    const o = orders.find(x => x.id === card.dataset.id); if (o) openModal(o);
  });
  $('orderForm').addEventListener('submit', e => {
    e.preventDefault();
    const id = $('oId').value || ('ord_' + Date.now().toString(36));
    const item = {
      id, itemName: $('oItemName').value.trim(), platform: $('oPlatform').value, status: $('oStatus').value,
      expressCompany: $('oExpressCompany').value.trim(), expressNo: $('oExpressNo').value.trim(),
      orderNo: $('oOrderNo').value.trim(), pickup: $('oPickup').value.trim(), updatedAt: Date.now()
    };
    const idx = orders.findIndex(x => x.id === id);
    if (idx >= 0) orders[idx] = item; else orders.unshift(item);
    saveLocal(); $('orderModal').classList.remove('open'); render();
  });
  $('btnDelOrder').addEventListener('click', () => {
    const id = $('oId').value; if (!id || !confirm('确定删除？')) return;
    orders = orders.filter(x => x.id !== id); saveLocal(); $('orderModal').classList.remove('open'); render();
  });

  async function pull() {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${getRepo()}/${getBranch()}/${ORDERS_PATH}?t=${Date.now()}`);
      if (!res.ok) return;
      const cloud = await res.json();
      if (Array.isArray(cloud.orders)) {
        const map = new Map(orders.map(o => [o.id, o]));
        for (const co of cloud.orders) {
          const lo = map.get(co.id);
          if (!lo || (co.updatedAt || 0) > (lo.updatedAt || 0)) map.set(co.id, co);
        }
        orders = Array.from(map.values()).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        saveLocal(); render();
      }
    } catch {}
  }

  $('btnSyncOrders').addEventListener('click', async () => {
    const token = getToken(); if (!token) return alert('请先在主页面完成管理员登录（填写 PAT）');
    const url = `https://api.github.com/repos/${getRepo()}/contents/${ORDERS_PATH}`;
    const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
    let sha = null;
    const gr = await fetch(`${url}?ref=${getBranch()}`, { headers });
    if (gr.ok) sha = (await gr.json()).sha;
    const payload = { version: 1, updatedAt: new Date().toISOString(), orders };
    const pr = await fetch(url, {
      method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'sync: 更新订单跟踪数据', content: encB64(JSON.stringify(payload, null, 2)), branch: getBranch(), ...(sha ? { sha } : {}) })
    });
    alert(pr.ok ? '✅ 订单同步完成！' : `同步失败 HTTP ${pr.status}`);
  });

  render();
  pull();
})();
