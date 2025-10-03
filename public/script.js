// ---------------- ELEMENT REFERENCES ----------------
const farmerForm = document.getElementById('farmerForm');
const buyerForm = document.getElementById('buyerForm');
const marketContainer = document.getElementById('marketItems');

const adminBtn = document.getElementById('adminBtn');
const sellerLoginBtn = document.getElementById('sellerLoginBtn');
const buyerLoginBtn = document.getElementById('buyerLoginBtn');

const dashboardModal = document.getElementById('dashboardModal');
const dashboardContent = document.getElementById('dashboardContent');
const closeModal = document.getElementById('closeModal');

let currentBuyerEmail = null;
let currentSellerToken = null;

// ---------------- HELPER FUNCTIONS ----------------
function pickImageForType(type){
    switch(type.toLowerCase()){
        case 'paddy': return '/images/paddy.webp';
        case 'cotton': return '/images/cotton.avif';
        case 'banana': return '/images/banana.avif';
        case 'millet': return '/images/millet.avif';
        case 'rice': return '/images/rice.avif';
        case 'wheat': return '/images/wheat.avif';
        case 'corn': return '/images/corn.webp';
        default: return '/images/default.jpeg';
    }
}

function openDashboard(html){
    dashboardContent.innerHTML = html;
    dashboardModal.classList.remove('hidden');
}

closeModal.addEventListener('click', ()=> dashboardModal.classList.add('hidden'));
function generateSellerToken() {
    const letter = String.fromCharCode(65 + Math.floor(Math.random() * 26)); // A-Z
    const digits = Math.floor(100000 + Math.random() * 900000); // 6 digits
    return letter + digits; // Example: A123456
}

// Grab elements
const filterCity = document.getElementById('filterCity');
const filterDistrict = document.getElementById('filterDistrict');
const filterState = document.getElementById('filterState');
const applyFilterBtn = document.getElementById('applyFilterBtn');
const clearFilterBtn = document.getElementById('clearFilterBtn');
const filterInfo = document.getElementById('filterInfo');
const marketItems = document.getElementById('marketItems');

let allItems = []; // this will hold all fetched marketplace items

// Fetch marketplace items from server
async function fetchMarketItems() {
    try {
        const res = await fetch('http://localhost:3000/api/farmers');
        allItems = await res.json();
        renderItems(allItems);
    } catch (err) {
        console.error(err);
        marketItems.innerHTML = '<p class="text-center text-red-500">Failed to load items.</p>';
    }
}

// Render items
function renderItems(items) {
    marketItems.innerHTML = '';
    if (!items.length) {
        marketItems.innerHTML = '<p class="text-center text-gray-500">No items found.</p>';
        return;
    }
    items.forEach(item => {
        const card = document.createElement('div');
        card.className = 'border rounded-lg p-3 bg-white shadow';
        card.innerHTML = `
            <h4 class="font-bold text-green-700">${item.waste_type}</h4>
            <p>${item.city}, ${item.district}, ${item.state}</p>
            <p>Qty: ${item.waste_qty}, Price/unit: ${item.waste_price}</p>
            <button class="buyBtn mt-2 px-3 py-1 bg-green-500 text-white rounded" 
                    data-token="${item.seller_token}" data-type="${item.waste_type}" 
                    data-price="${item.waste_price}" data-id="${item.id}">Buy</button>
        `;
        marketItems.appendChild(card);
    });

    attachBuyButtons();
}

// Apply filter
applyFilterBtn.addEventListener('click', () => {
    const cityVal = filterCity.value.trim().toLowerCase();
    const districtVal = filterDistrict.value.trim().toLowerCase();
    const stateVal = filterState.value.trim().toLowerCase();

    const filtered = allItems.filter(item => {
        const cityMatch = cityVal ? item.city.toLowerCase().includes(cityVal) : true;
        const districtMatch = districtVal ? item.district.toLowerCase().includes(districtVal) : true;
        const stateMatch = stateVal ? item.state.toLowerCase().includes(stateVal) : true;
        return cityMatch && districtMatch && stateMatch;
    });

    renderItems(filtered);

    filterInfo.textContent = filtered.length 
        ? `Showing ${filtered.length} item(s)` 
        : 'No items match your filter';
});

// Clear filter
clearFilterBtn.addEventListener('click', () => {
    filterCity.value = '';
    filterDistrict.value = '';
    filterState.value = '';
    filterInfo.textContent = '';
    renderItems(allItems);
});

// Call fetch on page load
fetchMarketItems();


// ---------------- FARMER REGISTRATION ----------------

// ---------------- FARMER REGISTRATION ----------------
if (farmerForm) {
    farmerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Fetch values from inputs (matching your HTML IDs)
        const name = document.getElementById('farmerName').value.trim();
        const location = document.getElementById('farmerLocation').value.trim();
        const city = document.getElementById('farmerCity').value.trim();
        const district = document.getElementById('farmerDistrict').value.trim();
        const state = document.getElementById('farmerState').value.trim();
        const waste_type = document.getElementById('wasteType').value.trim();
        const waste_qty = parseFloat(document.getElementById('wasteQty').value.trim());
        const waste_price = parseFloat(document.getElementById('wastePrice').value.trim());
        const photoInput = document.getElementById('wastePhoto');
        const seller_display_name = document.getElementById('farmerName').value.trim(); // optional: use name as display
        const market_rate = waste_price; // optional: can calculate differently

        if (!name || !waste_type || !waste_qty || !waste_price) {
            return alert("Please fill all required fields.");
        }

        // Get seller token (from input or auto-generate)
        let seller_token = document.getElementById('sellerTokenInput').value.trim();
if (!seller_token) {
    seller_token = generateSellerToken();
    document.getElementById('sellerTokenInput').value = seller_token;
    document.getElementById('currentSellerInfo').innerText = `Your seller token: ${seller_token}`;
}


        // Handle optional photo (just send file name or URL; for full upload, backend must handle file)
        let photo = '';
        if (photoInput && photoInput.files && photoInput.files[0]) {
            photo = photoInput.files[0].name; // send file name
        }

        const farmerData = {
            seller_token,
            name,
            location,
            city,
            district,
            state,
            waste_type,
            waste_qty,
            waste_price,
            market_rate,
            seller_display_name,
            photo
        };

        try {
            const res = await fetch('/api/farmers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(farmerData)
            });

            const data = await res.json();

            if (data.error) {
                alert("Failed to register farmer: " + data.error);
            } else {
                alert(`Farmer registered successfully!\nYour seller token: ${data.seller_token}`);

                farmerForm.reset();
                document.getElementById('currentSellerInfo').innerText = '';
            }
        } catch (err) {
            console.error("Error registering farmer:", err);
            alert("Something went wrong while registering farmer.");
        }
    });
}


// ---------------- MARKETPLACE ----------------
async function renderMarketItems(){
    try{
        const res = await fetch('http://localhost:3000/api/farmers');
        const items = await res.json();
        marketContainer.innerHTML='';
        items.forEach(item=>{
            const card = document.createElement('div');
            card.className='market-card border p-3 rounded shadow mb-3 bg-white';
            card.innerHTML=`
                <img src="${pickImageForType(item.waste_type)}" 
     class="w-full h-40 object-cover rounded">

                <div class="font-bold">${item.waste_type}</div>
                <div class="text-sm">${item.city}, ${item.state}</div>
                <div class="text-sm">Qty: ${item.waste_qty}, Price/unit: ${item.waste_price}</div>
                <button class="buyBtn mt-2 px-3 py-1 bg-green-500 text-white rounded" 
                        data-token="${item.seller_token}" data-type="${item.waste_type}" data-price="${item.waste_price}" data-id="${item.id}">Buy</button>
            `;
            marketContainer.appendChild(card);
        });

        document.querySelectorAll('.buyBtn').forEach(btn => {
    btn.addEventListener('click', async () => {
        if (!currentBuyerEmail) return alert('Please login as buyer first!');

        const qty = parseFloat(prompt('Enter quantity to buy:'));
        if (isNaN(qty) || qty <= 0) return;

        const token = btn.dataset.token;
        const itemId = btn.dataset.id; // farmer id
        const qtyDiv = btn.parentElement.querySelector('div:nth-child(4)'); 
        let parts = qtyDiv.innerText.split(',');
        let currentQty = parseFloat(parts[0].replace('Qty: ', '').trim());

        if (qty > currentQty) {
            return alert(`Only ${currentQty} units available!`);
        }

        try {
            const res = await fetch('http://localhost:3000/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ buyer_email: currentBuyerEmail, farmer_token: token, quantity: qty })
            });

            const data = await res.json();
            if (data.error) throw new Error(data.error);

            alert('Order placed successfully!');

            // Update quantity
            let newQty = currentQty - qty;
            qtyDiv.innerText = `Qty: ${newQty}, ${parts[1].trim()}`;

            const card = btn.parentElement;

            // Disable button if out of stock
            if (newQty <= 0) {
                btn.disabled = true;
                btn.classList.remove('bg-green-500', 'hover:bg-green-600');
                btn.classList.add('bg-gray-400', 'cursor-not-allowed');
                btn.innerText = 'Out of Stock';

                // Fade the entire card
                card.classList.add('opacity-50', 'pointer-events-none');
            }

        } catch (err) {
            console.error(err);
            alert('Failed to place order: ' + err.message);
        }
    });
});

    } catch(err){ console.error(err); }
}

renderMarketItems();

// ---------------- DELETE FUNCTIONS ----------------
async function deleteFarmer(id){
    if(!confirm('Are you sure to delete this farmer item?')) return;

    try{
        await fetch(`http://localhost:3000/api/farmers/${id}`, {method:'DELETE'});
        alert('Farmer item deleted.');

        // 1. Close dashboard modal
        dashboardModal.classList.add('hidden');

        // 2. Remove item from marketplace immediately
        const card = [...marketContainer.children].find(c => {
            const btn = c.querySelector('.buyBtn');
            return btn && parseInt(btn.dataset.id) === id;
        });
        if(card) marketContainer.removeChild(card);

        // Optional: refresh dashboard if needed
        // renderMarketItems();

    } catch(err){ 
        console.error(err); 
        alert('Failed to delete item'); 
    }
}


async function deleteBuyer(id){
    if(!confirm('Are you sure to delete this buyer?')) return;
    try{
        await fetch(`http://localhost:3000/api/buyers/${id}`, {method:'DELETE'});
        alert('Buyer deleted. Refresh dashboard.');
        dashboardModal.classList.add('hidden');
    } catch(err){ console.error(err); alert('Failed to delete buyer'); }
}

// ---------------- BUYER LOGIN ----------------
buyerLoginBtn.addEventListener('click', async ()=>{
    const email = prompt("Enter your registered buyer email:");
    if(!email) return alert("Email required");

    try{
        const res = await fetch('http://localhost:3000/api/buyer-login',{
            method:'POST', 
            headers:{'Content-Type':'application/json'}, 
            body:JSON.stringify({email})
        });
        const data = await res.json();
        if(data.error) return alert(data.error);
        currentBuyerEmail = email;

        // Tailwind card dashboard
        let html = `<h2 class="text-2xl font-bold mb-4 text-center">Orders for ${data.buyer.name}</h2>`;
        html += `<div class="overflow-x-auto"><table class="table-auto w-full border-collapse border border-gray-300">
                  <thead class="bg-green-200"><tr>
                  <th class="border px-4 py-2">Waste</th>
                  <th class="border px-4 py-2">Qty</th>
                  <th class="border px-4 py-2">Total</th>
                  <th class="border px-4 py-2">Status</th>
                  </tr></thead><tbody>`;
        data.orders.forEach(o=>{
            html += `<tr class="hover:bg-green-50">
                        <td class="border px-4 py-2">${o.waste_type}</td>
                        <td class="border px-4 py-2">${o.qty}</td>
                        <td class="border px-4 py-2">${o.total}</td>
                        <td class="border px-4 py-2">${o.status}</td>
                     </tr>`;
        });
        html += `</tbody></table></div>`;
        openDashboard(html);

    } catch(err){ console.error(err); alert('Buyer login failed'); }
});

// ---------------- SELLER LOGIN ----------------
sellerLoginBtn.addEventListener('click', async ()=>{
    const token = prompt('Enter your seller token:');
    if(!token) return alert('Token required');

    try{
        const res = await fetch('http://localhost:3000/api/seller-login',{
            method:'POST', 
            headers:{'Content-Type':'application/json'}, 
            body:JSON.stringify({token})
        });
        const data = await res.json();
        if(data.error) return alert(data.error);
        currentSellerToken = token;

        const res2 = await fetch('http://localhost:3000/api/farmers');
        const farmers = await res2.json();
        const myItems = farmers.filter(f=>f.seller_token===token);

        let html = `<h2 class="text-2xl font-bold mb-4 text-center">Seller Dashboard - ${data.seller.seller_display_name}</h2>`;
        html += `<div class="overflow-x-auto"><table class="table-auto w-full border-collapse border border-gray-300">
                 <thead class="bg-blue-200"><tr>
                 <th class="border px-4 py-2">Waste</th>
                 <th class="border px-4 py-2">Qty</th>
                 <th class="border px-4 py-2">Price/unit</th>
                 <th class="border px-4 py-2">Action</th>
                 </tr></thead><tbody>`;
        myItems.forEach(f=>{
            html += `<tr class="hover:bg-blue-50">
                        <td class="border px-4 py-2">${f.waste_type}</td>
                        <td class="border px-4 py-2">${f.waste_qty}</td>
                        <td class="border px-4 py-2">${f.waste_price}</td>
                        <td class="border px-4 py-2">
                          <button class="px-2 py-1 bg-red-500 text-white rounded" onclick="deleteFarmer(${f.id})">Remove</button>
                        </td>
                     </tr>`;
        });
        html += `</tbody></table></div>`;
        openDashboard(html);

    } catch(err){ console.error(err); alert('Seller login failed'); }
});

// ---------------- ADMIN LOGIN ----------------
adminBtn.addEventListener('click', async ()=>{
    const username = prompt('Admin username:');
    const password = prompt('Admin password:');
    if(!username || !password) return;

    try{
        const res = await fetch('http://localhost:3000/api/admin-login',{
            method:'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({username,password})
        });
        const data = await res.json();
        if(data.error) return alert(data.error);

        const buyersRes = await fetch('http://localhost:3000/api/buyers');
        const buyers = await buyersRes.json();
        const farmersRes = await fetch('http://localhost:3000/api/farmers');
        const farmers = await farmersRes.json();

        let html = `<h2 class="text-2xl font-bold mb-4 text-center">Admin Dashboard</h2>`;

        // Farmers table
        html += `<h3 class="font-semibold mt-2">Farmers</h3><div class="overflow-x-auto mb-4">
                 <table class="table-auto w-full border-collapse border border-gray-300">
                 <thead class="bg-gray-200"><tr>
                 <th class="border px-4 py-2">Name</th>
                 <th class="border px-4 py-2">Waste</th>
                 <th class="border px-4 py-2">Action</th></tr></thead><tbody>`;
        farmers.forEach(f=>{
            html += `<tr class="hover:bg-gray-50">
                        <td class="border px-4 py-2">${f.name}</td>
                        <td class="border px-4 py-2">${f.waste_type}</td>
                        <td class="border px-4 py-2">
                          <button class="px-2 py-1 bg-red-500 text-white rounded" onclick="deleteFarmer(${f.id})">Delete</button>
                        </td>
                     </tr>`;
        });
        html += `</tbody></table></div>`;

        // Buyers table
        html += `<h3 class="font-semibold mt-4">Buyers</h3><div class="overflow-x-auto">
                 <table class="table-auto w-full border-collapse border border-gray-300">
                 <thead class="bg-gray-200"><tr>
                 <th class="border px-4 py-2">Name</th>
                 <th class="border px-4 py-2">Email</th>
                 <th class="border px-4 py-2">Action</th></tr></thead><tbody>`;
        buyers.forEach(b=>{
            html += `<tr class="hover:bg-gray-50">
                        <td class="border px-4 py-2">${b.name}</td>
                        <td class="border px-4 py-2">${b.email}</td>
                        <td class="border px-4 py-2">
                          <button class="px-2 py-1 bg-red-500 text-white rounded" onclick="deleteBuyer(${b.id})">Delete</button>
                        </td>
                     </tr>`;
        });
        html += `</tbody></table></div>`;
        openDashboard(html);

    } catch(err){ console.error(err); alert('Admin login failed'); }
});
// ---------------- BUYER REGISTRATION ----------------
buyerForm.addEventListener('submit', async e => {
    e.preventDefault();
    const name = document.getElementById('buyerName').value.trim();
    const email = document.getElementById('buyerEmail').value.trim();

    if (!name || !email) return alert('Name and Email are required');

    try {
        const res = await fetch('http://localhost:3000/api/buyers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email })
        });
        const data = await res.json();
        if (data.error) throw new Error(data.error);
        alert('Buyer registered successfully! You can now login.');
        buyerForm.reset();
    } catch (err) {
        console.error(err);
        alert('Failed to register buyer');
    }
});


