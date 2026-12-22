import { createServer } from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';

export async function serve(port = 0) {
  const app = createServer((req, res) => {
    const route = req.url === '/' ? '/bug' : req.url;
    if (route !== '/bug' && route !== '/fixed') {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(page(route === '/fixed'));
  });
  app.listen(port, '127.0.0.1');
  await once(app, 'listening');
  const address = app.address();
  if (!address || typeof address === 'string') throw Error('Expected local TCP address');
  return { origin: 'http://127.0.0.1:' + address.port, stop: () => app.close() };
}

function page(fixed: boolean) {
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <title>Checkout lab</title><link rel="icon" href="data:,">
  <style>
    *{box-sizing:border-box}body{margin:0;background:#111b26;color:#f6fafc;font:28px/1.35 system-ui}
    main{max-width:740px;margin:7vh auto;padding:42px;border:2px solid #53677d;border-radius:26px;background:#1a2939}
    small{color:#8edfc6;letter-spacing:3px;font-size:18px}h1{font-size:44px;margin:24px 0}
    p{display:flex;justify-content:space-between;margin:18px 0}strong{font-variant-numeric:tabular-nums}
    button{font:inherit;background:#85efd1;color:#12242e;border:0;border-radius:12px;padding:14px;width:100%;margin-top:16px;cursor:pointer}
    button:disabled{background:#324354;color:#c3d6e5}hr{border:1px solid #405369}a{color:#bbd1ff}
  </style>
  <main><small>CHECKOUT LAB / LOCAL DEMO</small><section id="card">
   <h1>Review order</h1><p>Workshop ticket <strong>$80.00</strong></p>
   <button id="apply">Apply SAVE10</button>
   <hr><p>Total <strong id="total">$80.00</strong></p>
   <button id="order" disabled>Place order</button>
  </section></main>
  <script>
    const subtotal = 8000;
    let quoted = subtotal;
    const usd = cents => '$' + (cents / 100).toFixed(2);
    const apply = document.querySelector('#apply');
    const order = document.querySelector('#order');
    apply.onclick = () => {
      quoted = subtotal - Math.round(subtotal * 0.1);
      document.querySelector('#total').textContent = usd(quoted);
      apply.disabled = true;
      apply.textContent = 'SAVE10 applied';
      order.disabled = false;
    };
    order.onclick = () => {
      const paid = ${fixed ? 'quoted' : 'subtotal'};
      document.querySelector('#card').innerHTML =
        '<h1>Order confirmed</h1><p>Coupon <strong>SAVE10</strong></p>' +
        '<p>Paid <strong id="paid">' + usd(paid) + '</strong></p><hr>' +
        '<a href="">Start again</a>';
    };
  </script></html>`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { origin } = await serve(4173);
  console.log(origin + '/bug\n' + origin + '/fixed\nCtrl+C to exit');
}

