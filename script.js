 
    // Simple persistent cart implementation
    const API = 'https://dummyjson.com/products?limit=30';
    const gridEl = document.getElementById('grid');
    const loadingEl = document.getElementById('loading');
    const productsInfo = document.getElementById('products-info');

    const CART_KEY = 'simple_shop_cart_v1';
    let cart = {}; // id -> {id,title,price,qty,thumbnail}
    let productsMap = {}; // id -> product (cached)

    // Elements for cart UI
    const cartEl = document.getElementById('cart');
    const cartListEl = document.getElementById('cartList');
    const cartCountEl = document.getElementById('cart-count');
    const cartTotalEl = document.getElementById('cartTotal');
    const cartTotalWrap = document.getElementById('cartTotalWrap');
    const emptyEl = document.getElementById('empty');
    const cartToggle = document.getElementById('cartToggle');
    const closeCartBtn = document.getElementById('closeCart');
    const clearCartBtn = document.getElementById('clearCart');

    // ---------- localStorage persistence ----------
    function loadCartFromStorage(){
      try{
        const raw = localStorage.getItem(CART_KEY);
        if(raw){ cart = JSON.parse(raw) || {}; }
      }catch(e){ console.error('Failed to load cart', e); cart = {}; }
    }
    function saveCartToStorage(){
      try{ localStorage.setItem(CART_KEY, JSON.stringify(cart)); }catch(e){ console.error('Failed to save cart', e); }
    }

    // ---------- rendering ----------
    function renderProducts(products){
      gridEl.innerHTML = '';
      products.forEach(p=>{
        productsMap[p.id] = p;
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <img src="${p.thumbnail||p.images?.[0]||''}" alt="${escapeHtml(p.title)}">
          <div class="title">${escapeHtml(p.title)}</div>
          <div class="meta">
            <div class="price">$${p.price.toFixed(2)}</div>
            <button class="btn add" data-id="${p.id}">Add to Cart</button>
          </div>
        `;
        gridEl.appendChild(card);
      });
    }

    function renderCart(){
      // clear
      cartListEl.innerHTML = '';
      const items = Object.values(cart);
      if(items.length === 0){
        emptyEl.style.display = 'block';
        cartTotalWrap.style.display = 'none';
        cartCountEl.textContent = '0';
        return;
      }
      emptyEl.style.display = 'none';
      cartTotalWrap.style.display = '';

      // list
      items.forEach(item=>{
        const row = document.createElement('div');
        row.className = 'cart-item';
        row.innerHTML = `
          <img src="${item.thumbnail||''}" alt="${escapeHtml(item.title)}">
          <div class="meta">
            <div style="font-weight:600">${escapeHtml(item.title)}</div>
            <div style="color:var(--muted);font-size:0.9rem">$${item.price.toFixed(2)} × ${item.qty} = <strong>$${(item.price*item.qty).toFixed(2)}</strong></div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:.25rem">
            <div class="qty-controls">
              <button class="dec" data-id="${item.id}">-</button>
              <div style="min-width:28px;text-align:center">${item.qty}</div>
              <button class="inc" data-id="${item.id}">+</button>
            </div>
            <button class="btn ghost remove" data-id="${item.id}" style="margin-top:.35rem">Remove</button>
          </div>
        `;
        cartListEl.appendChild(row);
      });
      // totals and count
      const total = items.reduce((s,i)=> s + i.price * i.qty, 0);
      cartTotalEl.textContent = `$${total.toFixed(2)}`;
      const totalCount = items.reduce((s,i)=> s + i.qty, 0);
      cartCountEl.textContent = totalCount;
    }

    // ---------- cart operations ----------
    function addToCart(productId, qty = 1){
      const prod = productsMap[productId];
      if(!prod) return;
      const existing = cart[productId];
      if(existing){ existing.qty += qty; }
      else{
        cart[productId] = {
          id: prod.id,
          title: prod.title,
          price: Number(prod.price),
          qty: qty,
          thumbnail: prod.thumbnail || prod.images?.[0] || ''
        };
      }
      saveCartToStorage();
      renderCart();
    }
    function changeQty(productId, delta){
      const existing = cart[productId];
      if(!existing) return;
      existing.qty += delta;
      if(existing.qty <= 0) delete cart[productId];
      saveCartToStorage();
      renderCart();
    }
    function removeItem(productId){
      if(cart[productId]) delete cart[productId];
      saveCartToStorage();
      renderCart();
    }
    function clearCart(){ cart = {}; saveCartToStorage(); renderCart(); }

    // ---------- events ----------
    // add-to-cart buttons (delegation)
    gridEl.addEventListener('click', (ev)=>{
      const btn = ev.target.closest('.add');
      if(!btn) return;
      const id = btn.dataset.id;
      addToCart(Number(id), 1);
      // brief feedback
      btn.textContent = 'Added';
      setTimeout(()=> btn.textContent = 'Add to Cart', 800);
    });

    // cart list buttons
    cartListEl.addEventListener('click', (ev)=>{
      const inc = ev.target.closest('.inc');
      const dec = ev.target.closest('.dec');
      const rem = ev.target.closest('.remove');
      if(inc){ changeQty(Number(inc.dataset.id), 1); }
      else if(dec){ changeQty(Number(dec.dataset.id), -1); }
      else if(rem){ removeItem(Number(rem.dataset.id)); }
    });

    // cart open/close (mobile)
    function openCart(){ cartEl.classList.add('open'); cartToggle.setAttribute('aria-expanded','true'); }
    function closeCart(){ cartEl.classList.remove('open'); cartToggle.setAttribute('aria-expanded','false'); }
    cartToggle.addEventListener('click', ()=>{
      if(cartEl.classList.contains('open')) closeCart(); else openCart();
    });
    closeCartBtn.addEventListener('click', closeCart);
    clearCartBtn.addEventListener('click', ()=>{
      if(confirm('Clear the entire cart?')) clearCart();
    });

    // checkout placeholder
    document.getElementById('checkout').addEventListener('click', ()=>{
      alert('Checkout pressed — this demo does not implement payments.');
    });

    // ---------- fetch products ----------
    async function fetchProducts(){
      try{
        loadingEl.style.display = '';
        const res = await fetch(API);
        if(!res.ok) throw new Error(res.statusText);
        const data = await res.json();
        const products = data.products || [];
        renderProducts(products);
        productsInfo.textContent = `${products.length} products`;
      }catch(err){
        console.error(err);
        loadingEl.textContent = 'Failed to fetch products.';
        productsInfo.textContent = 'Failed';
      }finally{
        loadingEl.style.display = 'none';
      }
    }

    // ---------- utilities ----------
    function escapeHtml(str){ return String(str).replace(/[&<>"']/g, (m)=> ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"})[m]); }

    // ---------- init ----------
    (function init(){
      loadCartFromStorage();
      renderCart();
      fetchProducts();

      // keep cart visible on large screens (desktop) — ensure it's not off-screen
      if(window.innerWidth > 900) cartEl.classList.add('open');

      // ensure cart state sync if multiple tabs modify localStorage
      window.addEventListener('storage', (e)=>{
        if(e.key === CART_KEY){ loadCartFromStorage(); renderCart(); }
      });
    })();