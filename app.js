// Small client-only SPA to demonstrate FR-01..FR-08
// Data stored in localStorage under 'ws_demo_v1'

// --- Utilities ---
const storageKey = 'ws_demo_v1';
const MAX_LOGIN_ATTEMPTS = 5;

function now(){return Date.now()}

function loadState(){
	const raw = localStorage.getItem(storageKey);
	if(!raw) return initState();
	try{return JSON.parse(raw)}catch(e){return initState()}
}

function saveState(s){localStorage.setItem(storageKey, JSON.stringify(s))}

function initState(){
	// seed an admin and a sample user
	const s = {users:[], news:[], lecturers:[], portfolios:[], sessions:{}};
	// create admin and student with temporary plainPassword so initial login works immediately
	s.users.push({id:1,username:'admin',email:'admin@example.com',phone:'0810000000',passwordHash:null,plainPassword:'admin123',role:'admin',profile:{name:'ผู้ดูแลระบบ'},lockedUntil:null,attempts:0});
	s.users.push({id:2,username:'student',email:'student@example.com',phone:'0820000000',passwordHash:null,plainPassword:'student123',role:'user',profile:{name:'นักศึกษา ตัวอย่าง'},lockedUntil:null,attempts:0});

	// helper to build tiny SVG data URLs for demo images
	function svgDataUrl(svg){ return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg); }

	// sample news with image
	const newsImg = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="100%" height="100%" fill="%238b1a1a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="20" fill="white">งานสัมมนาวิชาการ</text></svg>`);
	s.news.push({id:1,title:'งานสัมมนาวิชาการ: แนวโน้ม AI',body:'เชิญเข้าร่วมงานสัมมนาเกี่ยวกับเทคโนโลยี AI และซอฟต์แวร์',date:new Date().toISOString(),approved:true,image:newsImg,authorId:1});

	// sample lecturers with profile images
	const lec1 = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" rx="20" fill="%236b0f0f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="20" fill="white">ผศ.ดร.สมชาย</text></svg>`);
	const lec2 = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" rx="20" fill="%238b1a1a"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="20" fill="white">ผศ.ดร.สุดา</text></svg>`);
	s.lecturers.push({id:1,name:'ผศ.ดร. สมชาย ใจดี',pos:'อาจารย์ประจำสาขา',bio:'เชี่ยวชาญด้านวิศวกรรมซอฟต์แวร์และการพัฒนาระบบขนาดใหญ่',approved:true,image:lec1});
	s.lecturers.push({id:2,name:'ผศ.ดร. สุดา รักษ์สถิต',pos:'อาจารย์ผู้เชี่ยวชาญ',bio:'สนใจด้านปัญญาประดิษฐ์และการประมวลผลภาษา',approved:true,image:lec2});

	// add 3 more sample lecturers
	const lec3 = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" rx="20" fill="%236b0f0f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="18" fill="white">ผศ.ดร.วัฒนา</text></svg>`);
	const lec4 = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" rx="20" fill="%238b1a1a"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="18" fill="white">รศ.ดร.ปวีณา</text></svg>`);
	const lec5 = svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="100%" height="100%" rx="20" fill="%236b0f0f"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" font-size="18" fill="white">ผศ.ดร.อาทิตย์</text></svg>`);
	s.lecturers.push({id:3,name:'ผศ.ดร. วัฒนา ใจกล้า',pos:'อาจารย์ด้านระบบกระจาย',bio:'งานวิจัยด้านระบบกระจายและสถาปัตยกรรมซอฟต์แวร์',approved:true,image:lec3});
	s.lecturers.push({id:4,name:'รศ.ดร. ปวีณา เกษมสุข',pos:'อาจารย์อาวุโส',bio:'ผลงานด้านการเรียนรู้ของเครื่องและการวิเคราะห์ข้อมูล',approved:true,image:lec4});
	s.lecturers.push({id:5,name:'ผศ.ดร. อาทิตย์ สมาน',pos:'อาจารย์ด้านความปลอดภัย',bio:'เชี่ยวชาญระบบความปลอดภัยและการทดสอบ',approved:true,image:lec5});
	// background: replace plainPassword with secure hash and save
	(async ()=>{
		for(const u of s.users){
			if(u.plainPassword){
				u.passwordHash = await hashPassword(u.plainPassword);
				delete u.plainPassword;
			}
		}
		saveState(s);
		render();
	})();
	return s;
}

// Password hashing using Web Crypto (PBKDF2)
async function hashPassword(password, saltHex){
	const enc = new TextEncoder();
	const pwKey = await crypto.subtle.importKey('raw', enc.encode(password), {name:'PBKDF2'}, false, ['deriveBits']);
	const salt = saltHex ? hexToBuf(saltHex) : crypto.getRandomValues(new Uint8Array(16));
	const params = {name:'PBKDF2',hash:'SHA-256',salt,iterations:100000};
	const derived = await crypto.subtle.deriveBits(params, pwKey, 256);
	const hash = bufToHex(new Uint8Array(derived));
	const saltH = bufToHex(salt);
	return saltH + ':' + hash; // store salt:hash
}

async function verifyPassword(password, stored){
	if(!stored) return false;
	const [salt,hash] = stored.split(':');
	const candidate = await hashPassword(password, salt);
	return candidate === stored;
}

function bufToHex(buf){return Array.from(buf).map(b=>b.toString(16).padStart(2,'0')).join('')}
function hexToBuf(hex){
	const bytes = new Uint8Array(hex.match(/.{1,2}/g).map(b=>parseInt(b,16)));
	return bytes;
}

// --- App State ---
let state = loadState();

// ensure initialization if empty
if(!state.users || state.users.length===0){
	// initState already saves and triggers render; short-circuit
}

// --- Routing & Rendering ---
function setHeaderActions(){
	const hdr = document.getElementById('hdr-actions');
	const session = getSession();
	hdr.innerHTML = '';
    // reset demo button (visible to everyone for convenience)
    const resetBtn = document.createElement('button'); resetBtn.textContent='รีเซ็ตตัวอย่าง'; resetBtn.className='ghost'; resetBtn.style.marginRight='12px'; resetBtn.onclick = ()=>{ if(!confirm('ต้องการรีเซ็ตข้อมูลตัวอย่างหรือไม่?')) return; resetDemoData(); };
    hdr.appendChild(resetBtn);
	if(session){
		// show avatar if exists
		if(session.user.profile && session.user.profile.avatar){
			const img = document.createElement('img'); img.src = session.user.profile.avatar; img.className='hdr-avatar'; img.alt='avatar'; img.style.width='36px'; img.style.height='36px'; img.style.objectFit='cover'; img.style.borderRadius='999px'; img.style.marginRight='8px'; hdr.appendChild(img);
		}
		const span = document.createElement('span');
		span.textContent = session.user.profile?.name || session.user.username;
		hdr.appendChild(span);
		const btn = document.createElement('button'); btn.textContent='ออกจากระบบ'; btn.onclick=logout; btn.style.marginLeft='12px';
		hdr.appendChild(btn);
		if(session.user.role==='admin'){
			const b=document.createElement('span'); b.className='admin-badge'; b.textContent='ผู้ดูแลระบบ'; b.style.marginLeft='8px'; hdr.appendChild(b);
		}
	}else{
		const l=document.createElement('button'); l.textContent='เข้าสู่ระบบ'; l.onclick=()=>navigate('login'); hdr.appendChild(l);
		const r=document.createElement('button'); r.textContent='ลงทะเบียน (ตัวอย่าง)'; r.onclick=()=>navigate('register'); r.style.marginLeft='8px'; hdr.appendChild(r);
	}
	renderTopNav();
}

function resetDemoData(){
	localStorage.removeItem(storageKey);
	sessionStorage.removeItem(storageKey+':session');
	// reload state and render (initState will reseed)
	state = loadState();
	render();
}

function renderTopNav(){
	const nav = document.getElementById('top-nav');
	if(!nav) return;
	const session = getSession();
	nav.innerHTML = '';
	// common links
	const links = [
		{label:'หน้าหลัก', href:'home'},
		{label:'ข่าวสาร', href:'news'},
		{label:'อาจารย์', href:'lecturers'},
		{label:'ผลงาน', href:'portfolios'}
	];
	links.forEach(l=>{
		const a = document.createElement('a'); a.href = '#'+l.href; a.textContent = l.label; a.onclick = (e)=>{ e.preventDefault(); navigate(l.href); };
		// active state
		if(location.hash.slice(1).split('/')[0] === l.href) a.classList.add('active');
		nav.appendChild(a);
	});
	// user-specific
	if(session){
		const a = document.createElement('a'); a.href='#profile'; a.textContent='โปรไฟล์'; a.onclick=(e)=>{ e.preventDefault(); navigate('profile'); };
		nav.appendChild(a);
	}
	if(session && session.user.role==='admin'){
		const a = document.createElement('a'); a.href='#admin'; a.textContent='ผู้ดูแล'; a.onclick=(e)=>{ e.preventDefault(); navigate('admin'); };
		nav.appendChild(a);
	}
}

function navigate(route, params){
	window.history.pushState({route,params},'', '#'+route+(params?'/'+(params.id||''):'') );
	render();
}

window.addEventListener('popstate',render);

function getSession(){
	try{
		const s = JSON.parse(sessionStorage.getItem(storageKey+':session')||'null');
		if(!s) return null;
		// attach user fresh from state
		const user = state.users.find(u=>u.id===s.userId);
		if(!user) return null;
		return {user};
	}catch(e){return null}
}

function createSession(user){
	sessionStorage.setItem(storageKey+':session', JSON.stringify({userId:user.id,created:now()}));
}

function clearSession(){
	sessionStorage.removeItem(storageKey+':session');
}

// helper to render edit link/button depending on role/ownership
function getEditLinkFor(kind, id){
	const session = getSession(); if(!session) return '';
	if(kind==='news' || kind==='lecturer'){
		if(session.user.role==='admin') return `<a href="#edit-${kind}/${id}" onclick="event.preventDefault();navigate('edit-${kind}',{id:${id}})" class="link">แก้ไข</a>`;
		return '';
	}
	if(kind==='portfolio'){
		const p = state.portfolios.find(x=>x.id===id);
		if(session.user.role==='admin' || (p && p.authorId===session.user.id)) return `<a href="#edit-portfolio/${id}" onclick="event.preventDefault();navigate('edit-portfolio',{id:${id}})" class="link">แก้ไข</a>`;
		return '';
	}
	return '';
}

// small helper to render an approval status badge (HTML)
function approvedBadge(isApproved){
	const label = isApproved? 'อนุมัติ' : 'รออนุมัติ';
	return `<span class="status-cell" title="${label}"><span class="status-dot ${isApproved? 'approved':'pending'}" aria-hidden="true"></span><span class="status-label">${label}</span></span>`;
}

// --- Auth Flows ---
async function doLogin(username, password){
	const user = state.users.find(u=>u.username===username || u.email===username);
	if(!user) return {ok:false,msg:'ไม่พบผู้ใช้'};
	// check locked
	if(user.lockedUntil && user.lockedUntil > now()){
		return {ok:false,msg:`บัญชีถูกล็อกจนถึง ${new Date(user.lockedUntil).toLocaleString()}`};
	}
	// support plainPassword fallback for seeded users (upgrade on first login)
	let ok = false;
	if(user.plainPassword){
		ok = (password === user.plainPassword);
		if(ok){
			// upgrade to hashed password
			user.passwordHash = await hashPassword(password);
			delete user.plainPassword;
			saveState(state);
		}
	} else {
		ok = await verifyPassword(password, user.passwordHash);
	}
	if(!ok){
		user.attempts = (user.attempts||0) + 1;
		if(user.attempts >= MAX_LOGIN_ATTEMPTS){
			user.lockedUntil = now() + 15*60*1000; // 15 minutes lock
			user.attempts = 0;
		}
		saveState(state);
		return {ok:false,msg:'รหัสผ่านไม่ถูกต้อง'};
	}
	// success
	user.attempts = 0; user.lockedUntil = null; saveState(state);
	createSession(user);
	return {ok:true,user};
}

function logout(){
	clearSession();
	// clear any sensitive caches (simulated)
	// navigate to public home
	navigate('home');
	render();
}

// --- Forgot password (simulate OTP / reset link) ---
const resetRequests = {}; // in-memory OTP/reset token store {token:{userId,expires}}

function sendResetByContact(contact){
	const user = state.users.find(u=>u.email===contact || u.phone===contact);
	if(!user) return {ok:false,msg:'ไม่พบผู้ใช้ที่ตรงกับข้อมูลติดต่อนี้'};
	const token = Math.random().toString(36).slice(2,10);
	resetRequests[token] = {userId:user.id,expires: now() + 15*60*1000};
	// in real system: send email/SMS. Here we return token for demo.
	return {ok:true,token};
}

function useResetToken(token, newPassword){
	const rec = resetRequests[token];
	if(!rec) return {ok:false,msg:'ลิงค์ไม่ถูกต้องหรือหมดอายุ'};
	if(rec.expires < now()){ delete resetRequests[token]; return {ok:false,msg:'ลิงค์หมดอายุ'} }
	const user = state.users.find(u=>u.id===rec.userId); if(!user) return {ok:false,msg:'ผู้ใช้ไม่ถูกต้อง'};
	return hashPassword(newPassword).then(h=>{ user.passwordHash = h; saveState(state); delete resetRequests[token]; return {ok:true} });
}

// --- Admin actions (simple) ---
function requireAdmin(){ const s=getSession(); if(!s || s.user.role!=='admin') throw new Error('ต้องเป็น Admin'); }

// --- Render pages ---
function render(){
	state = loadState();
	setHeaderActions();
	const root = document.getElementById('app');
	const route = (location.hash||'#home').slice(1).split('/')[0];
	const param = (location.hash||'#home').slice(1).split('/')[1] || null;
	if(route==='login') return renderLogin(root);
	if(route==='register') return renderRegister(root);
	if(route==='forgot') return renderForgot(root);
	if(route==='reset') return renderReset(root,param);
	if(route==='admin') return renderAdmin(root);
	if(route==='edit-news') return renderEditNews(root,param);
	if(route==='edit-lecturer') return renderEditLecturer(root,param);
	if(route==='edit-portfolio') return renderEditPortfolio(root,param);
	if(route==='profile') return renderProfile(root);
	if(route==='news') return renderNews(root);
	if(route==='lecturers') return renderLecturers(root);
	if(route==='portfolios') return renderPortfolios(root);
	return renderHome(root);
}

function renderHome(root){
	root.innerHTML = '';
	const session = getSession();
	const el = document.createElement('div');
		el.innerHTML = `
			<div class="grid">
				<div>
					<h2>หน้าหลัก</h2>
					<!-- banner container: place img/home-banner.png to override -->
					<div id="home-banner-container" style="margin:12px 0"></div>
					<p>ยินดีต้อนรับสู่ระบบตัวอย่างของสาขาวิชา วิศวกรรมซอฟต์แวร์</p>
					<div id="news-list" class="card"></div>
					<h3>ผลงานล่าสุด</h3>
					<div id="portfolio-list" class="card"></div>
				</div>
				<aside>
					<div class="card">
						<h4>เมนู</h4>
						<nav>
							<a href="#news">ข่าวสาร</a>
							<a href="#lecturers">อาจารย์ประจำสาขา</a>
							<a href="#portfolios">ผลงาน</a>
							${session?'<a href="#profile">โปรไฟล์</a>':''}
							${session && session.user.role==='admin'?'<a href="#admin">Admin</a>':''}
						</nav>
					</div>
					<div class="card">
						<h4>บัญชีตัวอย่าง</h4>
						<p class="muted">admin / admin123 (ผู้ดูแลระบบ)</p>
						<p class="muted">student / student123 (ผู้ใช้)</p>
					</div>
				</aside>
			</div>
		`;
	root.appendChild(el);
		// setup resilient banner: prefer img/home-banner.png, else first approved news image, else default SVG
		try{
			const bannerContainer = document.getElementById('home-banner-container');
			if(bannerContainer){
				const img = document.createElement('img');
				img.alt = 'แบนเนอร์หน้าแรก';
				img.style.width = '100%'; img.style.height = 'auto'; img.style.borderRadius='8px'; img.style.objectFit='cover';
				img.src = 'img/home-banner.png';
				img.onerror = function(){
					try{
						// fallback: first approved news image
						const fn = state.news.find(n=>n.approved && n.image);
						if(fn){ this.onerror=null; this.src = fn.image; return; }
					}catch(e){}
					// final fallback: simple SVG banner data URL
					this.onerror=null;
					this.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300"><rect width="100%" height="100%" fill="#8b1a1a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-size="36" fill="#fff">สาขาวิชา วิศวกรรมซอฟต์แวร์</text></svg>`);
				};
				bannerContainer.appendChild(img);
			}
		}catch(e){console.warn('banner setup failed',e)}
	// populate news
	const newsList = document.getElementById('news-list');
	const published = state.news.filter(n=>n.approved).slice().reverse();
		if(!published.length){
			newsList.innerHTML = '<h3>ข่าวสารและกิจกรรม</h3><div class="muted">ยังไม่มีข่าวสารที่เผยแพร่</div>';
		} else {
			let html = '<h3>ข่าวสารและกิจกรรม</h3><ul>';
			for(const n of published){
				html += '<li style="display:flex;gap:12px;align-items:center">';
				if(n.image) html += `<div><img src="${n.image}" style="width:120px;height:64px;object-fit:cover;border-radius:8px"></div>`;
				html += `<div style="flex:1"><strong>${n.title}</strong><div class="muted">${new Date(n.date).toLocaleDateString()}</div><div>${n.body||''}</div></div>`;
				html += getEditLinkFor('news', n.id) || '';
				html += '</li>';
			}
			html += '</ul>';
			newsList.innerHTML = html;
		}
	// portfolios
	const portList = document.getElementById('portfolio-list');
	const pubs = state.portfolios.filter(p=>p.approved).slice().reverse();
	portList.innerHTML = pubs.length? '<ul>'+pubs.map(p=>`<li>${p.title} - ${p.year}</li>`).join(''):'<div class="muted">ยังไม่มีผลงาน</div>';
}

function renderLogin(root){
	root.innerHTML = '';
	const card = document.createElement('div'); card.className='card';
	card.innerHTML = `
		<h2>เข้าสู่ระบบ</h2>
		<form id="login-form">
			<label>ชื่อผู้ใช้ / อีเมล<input id="login-username" required></label>
			<label>รหัสผ่าน<input id="login-password" type="password" required></label>
			<div style="display:flex;gap:8px"><button type="submit">เข้าสู่ระบบ</button><button type="button" id="btn-forgot" class="link">ลืมรหัสผ่าน?</button></div>
		</form>
	`;
	root.appendChild(card);
	document.getElementById('btn-forgot').onclick = ()=>navigate('forgot');
	const f = document.getElementById('login-form');
	f.onsubmit = async (e)=>{
		e.preventDefault();
		const u = document.getElementById('login-username').value.trim();
		const p = document.getElementById('login-password').value;
		const res = await doLogin(u,p);
		if(!res.ok){ alert(res.msg); return; }
		// redirect to home or admin
		alert('เข้าสู่ระบบสำเร็จ');
		if(res.user.role==='admin') navigate('admin'); else navigate('home');
		render();
	}
}

function renderRegister(root){
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>ลงทะเบียน (ตัวอย่าง)</h2>
		<form id="reg-form">
			<label>ชื่อผู้ใช้<input id="reg-username" required></label>
			<label>อีเมล<input id="reg-email" required type="email"></label>
			<label>เบอร์โทร<input id="reg-phone" required></label>
			<label>รหัสผ่าน<input id="reg-password" required type="password"></label>
			<button type="submit">ลงทะเบียน</button>
		</form>`;
	root.appendChild(c);
	document.getElementById('reg-form').onsubmit = async e=>{
		e.preventDefault();
		const u=document.getElementById('reg-username').value.trim();
		const email=document.getElementById('reg-email').value.trim();
		const phone=document.getElementById('reg-phone').value.trim();
		const pw=document.getElementById('reg-password').value;
		if(state.users.find(x=>x.username===u || x.email===email)) return alert('มีผู้ใช้/อีเมลนี้แล้ว');
		const h = await hashPassword(pw);
		const id = (state.users.reduce((a,b)=>Math.max(a,b.id||0),0)||0)+1;
		state.users.push({id,username:u,email,phone,passwordHash:h,role:'user',profile:{name:u},lockedUntil:null,attempts:0});
		saveState(state);
		alert('ลงทะเบียนสำเร็จ โปรดเข้าสู่ระบบ');
		navigate('login'); render();
	}
}

function renderForgot(root){
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>ลืมรหัสผ่าน</h2>
		<p class="muted">กรอกอีเมลหรือเบอร์โทรที่ลงทะเบียนไว้ ระบบจะส่งลิงค์รีเซ็ต (จำลอง)</p>
		<form id="forgot-form">
			<label>อีเมลหรือเบอร์โทร<input id="forgot-contact" required></label>
			<button type="submit">ส่งลิงค์/OTP</button>
		</form>
		<div id="forgot-result" style="margin-top:8px"></div>
	`;
	root.appendChild(c);
	document.getElementById('forgot-form').onsubmit = e=>{
		e.preventDefault();
		const cval = document.getElementById('forgot-contact').value.trim();
		const res = sendResetByContact(cval);
		const out = document.getElementById('forgot-result');
		if(!res.ok) return out.innerHTML = `<div class="muted">${res.msg}</div>`;
		out.innerHTML = `<div>ลิงก์รีเซ็ต (ตัวอย่าง): <code>${location.origin+location.pathname}#reset/${res.token}</code> (หมดอายุ 15 นาที)</div>`;
	}
}

function renderReset(root,token){
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>ตั้งรหัสผ่านใหม่</h2>
		<form id="reset-form">
			<label>รหัสผ่านใหม่<input id="reset-pw" required type="password"></label>
			<button type="submit">ตั้งรหัสผ่านใหม่</button>
		</form>
		<div id="reset-result" style="margin-top:8px"></div>`;
	root.appendChild(c);
	document.getElementById('reset-form').onsubmit = async e=>{
		e.preventDefault();
		const pw = document.getElementById('reset-pw').value;
		const res = await useResetToken(token,pw);
		const out = document.getElementById('reset-result');
		out.innerHTML = res.ok?'<div>ตั้งรหัสผ่านสำเร็จ โปรดเข้าสู่ระบบ</div>':'<div class="muted">'+res.msg+'</div>';
	}
}

function renderProfile(root){
	const session = getSession(); if(!session) return navigate('login');
	root.innerHTML = '';
	const user = state.users.find(u=>u.id===session.user.id);
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>โปรไฟล์</h2>
		<form id="profile-form">
			<div style="display:flex;gap:12px;align-items:center">
				<div>
					<label style="display:block;font-weight:600;margin-bottom:6px">รูปประจำตัว</label>
					${user.profile && user.profile.avatar? `<img src="${user.profile.avatar}" class="profile-preview" style="width:84px;height:84px;border-radius:12px;object-fit:cover;border:1px solid rgba(0,0,0,0.06)">` : `<div class="profile-preview" style="width:84px;height:84px;border-radius:12px;background:var(--bg);display:flex;align-items:center;justify-content:center;color:var(--muted);border:1px dashed rgba(0,0,0,0.04)">ไม่มีรูป</div>`}
				</div>
				<div style="flex:1">
					<label>อัพโหลดรูป (PNG/JPG, &lt; 2MB)<input id="pf-avatar" type="file" accept="image/*"></label>
					<label>ชื่อ<input id="pf-name" value="${user.profile?.name||''}" required></label>
					<label>อีเมล<input id="pf-email" value="${user.email||''}" required></label>
					<label>เบอร์โทร<input id="pf-phone" value="${user.phone||''}" required></label>
				</div>
			</div>
			<button type="submit">บันทึก</button>
		</form>
	`;
	root.appendChild(c);
	document.getElementById('profile-form').onsubmit = async e=>{
		e.preventDefault();
		const name=document.getElementById('pf-name').value.trim();
		const email=document.getElementById('pf-email').value.trim();
		const phone=document.getElementById('pf-phone').value.trim();
		// basic validation: unique email
		if(state.users.find(u=>u.email===email && u.id!==user.id)) return alert('อีเมลนี้ถูกใช้แล้ว');
		// handle avatar file if selected
		const fileInput = document.getElementById('pf-avatar');
		if(fileInput && fileInput.files && fileInput.files[0]){
			const file = fileInput.files[0];
			if(file.size > 2*1024*1024) return alert('ไฟล์ต้องมีขนาดน้อยกว่า 2MB');
			// read as data URL
			const dataUrl = await new Promise((res,rej)=>{
				const r = new FileReader(); r.onload = ()=>res(r.result); r.onerror = rej; r.readAsDataURL(file);
			});
			user.profile = user.profile||{}; user.profile.avatar = dataUrl;
		}
		user.profile = user.profile||{}; user.profile.name=name; user.email=email; user.phone=phone; saveState(state); alert('บันทึกสำเร็จ'); render();
	}
}

function renderNews(root){
	root.innerHTML = '';
	const session = getSession();
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>ข่าวสารและกิจกรรม</h2>
		${session && session.user.role==='admin' ? `<form id="news-form"><label>หัวข้อ<input id="news-title" required></label><label>รายละเอียด<textarea id="news-body"></textarea></label><label>วันที่<input id="news-date" type="date"></label><label>รูปภาพประกอบ<input id="news-image" type="file" accept="image/*"></label><button type="submit">เพิ่มข่าว (ต้องอนุมัติ)</button></form>` : ''}
		<div id="news-list"></div>`;
	root.appendChild(c);
	if(session && session.user.role==='admin'){
		document.getElementById('news-form').onsubmit = async e=>{
			e.preventDefault();
			const t=document.getElementById('news-title').value.trim();
			const b=document.getElementById('news-body').value.trim();
			const d=document.getElementById('news-date').value||new Date().toISOString();
			// optional image
			let img = null;
			const nf = document.getElementById('news-image');
			if(nf && nf.files && nf.files[0]){
				const file = nf.files[0];
				if(file.size > 2*1024*1024){ alert('รูปเกิน 2MB'); return; }
				img = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
			}
			state.news.push({id: (state.news.reduce((a,b)=>Math.max(a,b.id||0),0)||0)+1, title:t,body:b,date:d,approved:false,authorId:session.user.id,image:img});
			saveState(state); alert('เพิ่มข่าวแล้ว รอการอนุมัติ'); render();
		}
	}
	const list = document.getElementById('news-list');
	if(session && session.user.role==='admin'){
		list.innerHTML = '<h3>รายการข่าว (สำหรับ ผู้ดูแล)</h3>' + (state.news.length?'<table><thead><tr><th>รูป</th><th>หัวข้อ</th><th>วันที่</th><th>อนุมัติ</th><th>การดำเนินการ</th></tr></thead><tbody>'+state.news.map(n=>`<tr><td>${n.image?`<img src="${n.image}" style="width:80px;height:48px;object-fit:cover;border-radius:6px">`:'-'}</td><td>${n.title}</td><td>${new Date(n.date).toLocaleDateString()}</td><td>${approvedBadge(n.approved)}</td><td><button data-id="${n.id}" class="btn-approve">อนุมัติ</button> <button data-id="${n.id}" class="btn-del">ลบ</button></td></tr>`).join('')+'</tbody></table>':'<div class="muted">ยังไม่มีข่าว</div>');
		list.querySelectorAll('.btn-approve').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const n=state.news.find(x=>x.id===id); n.approved=true; saveState(state); render(); });
		list.querySelectorAll('.btn-del').forEach(b=>b.onclick=e=>{ if(!confirm('ลบข่าวใช่หรือไม่?')) return; const id=Number(e.target.dataset.id); state.news = state.news.filter(x=>x.id!==id); saveState(state); render(); });
	}else{
	const pubs = state.news.filter(n=>n.approved).slice().reverse();
	list.innerHTML = pubs.length? '<ul>'+pubs.map(n=>`<li style="display:flex;gap:12px;align-items:center"><div>${n.image?`<img src="${n.image}" style="width:120px;height:64px;object-fit:cover;border-radius:8px">`:''}</div><div><strong>${n.title}</strong><div class="muted">${new Date(n.date).toLocaleDateString()}</div><div>${n.body||''}</div></div></li>`).join('') : '<div class="muted">ยังไม่มีข่าวสารที่เผยแพร่</div>';
	}
}

function renderLecturers(root){
	root.innerHTML = '';
	const session = getSession();
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>รายชื่ออาจารย์ประจำสาขา</h2>
		${session && session.user.role==='admin' ? `<form id="lec-form"><label>ชื่อ<input id="lec-name" required></label><label>ตำแหน่ง<input id="lec-pos"></label><label>ประวัติ<textarea id="lec-bio"></textarea></label><label>รูปโปรไฟล์<input id="lec-image" type="file" accept="image/*"></label><button type="submit">เพิ่มอาจารย์ (ต้องอนุมัติ)</button></form>` : ''}
		<div id="lec-list"></div>`;
	root.appendChild(c);
	if(session && session.user.role==='admin'){
		document.getElementById('lec-form').onsubmit = async e=>{
			e.preventDefault();
			const name = document.getElementById('lec-name').value.trim();
			const pos = document.getElementById('lec-pos').value.trim();
			const bio = document.getElementById('lec-bio').value.trim();
			let img = null;
			const lf = document.getElementById('lec-image');
			if(lf && lf.files && lf.files[0]){
				const file = lf.files[0];
				if(file.size > 2*1024*1024){ alert('รูปเกิน 2MB'); return; }
				img = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
			}
			state.lecturers.push({id:(state.lecturers.reduce((a,b)=>Math.max(a,b.id||0),0)||0)+1,name, pos, bio, approved:false, image:img});
			saveState(state); alert('เพิ่มอาจารย์แล้ว รอการอนุมัติ'); render();
		}
	}
	const list = document.getElementById('lec-list');
	if(session && session.user.role==='admin'){
	list.innerHTML = state.lecturers.length? '<table><thead><tr><th>รูป</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>approved</th><th>action</th></tr></thead><tbody>'+state.lecturers.map(l=>`<tr><td>${l.image?`<img src="${l.image}" class="thumb-circle small">`:'-'}</td><td>${l.name}</td><td>${l.pos||''}</td><td>${approvedBadge(l.approved)}</td><td><button data-id="${l.id}" class="btn-approve">approve</button></td></tr>`).join('')+'</tbody></table>' : '<div class="muted">ยังไม่มีข้อมูลอาจารย์</div>';
		list.querySelectorAll('.btn-approve').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const rec=state.lecturers.find(x=>x.id===id); rec.approved=true; saveState(state); render(); });
	}else{
	const pubs = state.lecturers.filter(l=>l.approved);
	if(!pubs.length){
		list.innerHTML = '<div class="muted">ยังไม่มีข้อมูลอาจารย์ที่เผยแพร่</div>';
	} else {
		let html = '<ul>';
		for(const l of pubs){
			html += '<li style="display:flex;gap:12px;align-items:flex-start">';
			if(l.image) html += `<div><img src="${l.image}" class="thumb-circle"></div>`;
			html += `<div style="flex:1"><strong>${l.name}</strong> - ${l.pos||''}<div class="muted">${l.bio||''}</div></div>`;
			html += getEditLinkFor('lecturer', l.id) || '';
			html += '</li>';
		}
		html += '</ul>';
		list.innerHTML = html;
	}
	}
}

function renderPortfolios(root){
	root.innerHTML = '';
	const session = getSession();
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>ผลงาน</h2>
		${session? `<form id="pf-form"><label>ชื่อผลงาน<input id="pf-title" required></label><label>ปี<input id="pf-year" type="number"></label><label>รายละเอียด<textarea id="pf-desc"></textarea></label><label>รูปประกอบ<input id="pf-image" type="file" accept="image/*"></label><button type="submit">เพิ่มผลงาน (ต้องอนุมัติ)</button></form>` : '<div class="muted">กรุณาเข้าสู่ระบบเพื่อเพิ่มผลงาน</div>'}
		<div id="pf-list"></div>`;
	root.appendChild(c);
	if(session){ document.getElementById('pf-form').onsubmit = async e=>{ e.preventDefault(); const imgEl = document.getElementById('pf-image'); let img=null; if(imgEl && imgEl.files && imgEl.files[0]){ const f=imgEl.files[0]; if(f.size>2*1024*1024){ alert('รูปเกิน 2MB'); return; } img = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(f); }); } state.portfolios.push({id:(state.portfolios.reduce((a,b)=>Math.max(a,b.id||0),0)||0)+1,title:document.getElementById('pf-title').value,year:document.getElementById('pf-year').value,desc:document.getElementById('pf-desc').value,authorId:session.user.id,approved:false,image:img}); saveState(state); alert('เพิ่มผลงานแล้ว รอการอนุมัติ'); render(); } }
	const list = document.getElementById('pf-list');
	const pubs = state.portfolios.filter(p=>p.approved).slice().reverse();
	if(!pubs.length){ list.innerHTML = '<div class="muted">ยังไม่มีผลงานที่เผยแพร่</div>'; } else {
		let html = '<ul>';
		for(const p of pubs){
			html += '<li style="display:flex;gap:12px;align-items:center">';
			if(p.image) html += `<div><img src="${p.image}" class="pf-thumb"></div>`;
			html += `<div style="flex:1"><strong>${p.title}</strong> (${p.year})<div class="muted">${p.desc||''}</div></div>`;
			html += getEditLinkFor('portfolio', p.id) || '';
			html += '</li>';
		}
		html += '</ul>';
		list.innerHTML = html;
	}
	if(session && session.user.role==='admin'){
		// admin can approve via admin panel
	}
}

function renderEditNews(root, id){
	const session = getSession(); if(!session || session.user.role!=='admin') return navigate('login');
	const nid = Number(id);
	const item = state.news.find(n=>n.id===nid); if(!item) return navigate('admin');
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>แก้ไขข่าว</h2>
		<form id="edit-news-form">
			<label>หัวข้อ<input id="edit-news-title" value="${item.title}"></label>
			<label>รายละเอียด<textarea id="edit-news-body">${item.body||''}</textarea></label>
			<label>วันที่<input id="edit-news-date" type="date" value="${new Date(item.date).toISOString().slice(0,10)}"></label>
			<label>รูปภาพ<input id="edit-news-image" type="file" accept="image/*"></label>
			<label><input type="checkbox" id="edit-news-approved" ${item.approved? 'checked':''}> อนุมัติ</label>
			<button type="submit">บันทึก</button>
		</form>`;
	root.appendChild(c);
	document.getElementById('edit-news-form').onsubmit = async e=>{
		e.preventDefault();
		const t = document.getElementById('edit-news-title').value.trim();
		const b = document.getElementById('edit-news-body').value.trim();
		const d = document.getElementById('edit-news-date').value || new Date().toISOString();
		const nf = document.getElementById('edit-news-image');
		if(nf && nf.files && nf.files[0]){
			const file = nf.files[0]; if(file.size > 2*1024*1024) return alert('รูปเกิน 2MB');
			item.image = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); });
		}
		item.title = t; item.body = b; item.date = d; item.approved = !!document.getElementById('edit-news-approved').checked;
		saveState(state); alert('บันทึกข่าวแล้ว'); navigate('admin'); render();
	}
}

function renderEditLecturer(root, id){
	const session = getSession(); if(!session || session.user.role!=='admin') return navigate('login');
	const lid = Number(id);
	const item = state.lecturers.find(n=>n.id===lid); if(!item) return navigate('admin');
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>แก้ไขอาจารย์</h2>
		<form id="edit-lec-form">
			<label>ชื่อ<input id="edit-lec-name" value="${item.name}"></label>
			<label>ตำแหน่ง<input id="edit-lec-pos" value="${item.pos||''}"></label>
			<label>ประวัติ<textarea id="edit-lec-bio">${item.bio||''}</textarea></label>
			<label>รูปโปรไฟล์<input id="edit-lec-image" type="file" accept="image/*"></label>
			<label><input type="checkbox" id="edit-lec-approved" ${item.approved? 'checked':''}> อนุมัติ</label>
			<button type="submit">บันทึก</button>
		</form>`;
	root.appendChild(c);
	document.getElementById('edit-lec-form').onsubmit = async e=>{
		e.preventDefault();
		const name = document.getElementById('edit-lec-name').value.trim();
		const pos = document.getElementById('edit-lec-pos').value.trim();
		const bio = document.getElementById('edit-lec-bio').value.trim();
		const lf = document.getElementById('edit-lec-image');
		if(lf && lf.files && lf.files[0]){ const file = lf.files[0]; if(file.size > 2*1024*1024) return alert('รูปเกิน 2MB'); item.image = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
		item.name = name; item.pos = pos; item.bio = bio; item.approved = !!document.getElementById('edit-lec-approved').checked;
		saveState(state); alert('บันทึกอาจารย์แล้ว'); navigate('admin'); render();
	}
}

function renderEditPortfolio(root, id){
	const session = getSession(); if(!session) return navigate('login');
	const pid = Number(id);
	const item = state.portfolios.find(p=>p.id===pid); if(!item) return navigate('home');
	// only author or admin can edit
	if(item.authorId !== session.user.id && session.user.role !== 'admin') return navigate('home');
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>แก้ไขผลงาน</h2>
		<form id="edit-pf-form">
			<label>ชื่อผลงาน<input id="edit-pf-title" value="${item.title}"></label>
			<label>ปี<input id="edit-pf-year" value="${item.year}"></label>
			<label>รายละเอียด<textarea id="edit-pf-desc">${item.desc||''}</textarea></label>
			<label>รูปประกอบ<input id="edit-pf-image" type="file" accept="image/*"></label>
			<label><input type="checkbox" id="edit-pf-approved" ${item.approved? 'checked':''}> อนุมัติ</label>
			<button type="submit">บันทึก</button>
		</form>`;
	root.appendChild(c);
	document.getElementById('edit-pf-form').onsubmit = async e=>{
		e.preventDefault();
		const title = document.getElementById('edit-pf-title').value.trim();
		const year = document.getElementById('edit-pf-year').value.trim();
		const desc = document.getElementById('edit-pf-desc').value.trim();
		const pf = document.getElementById('edit-pf-image');
		if(pf && pf.files && pf.files[0]){ const file = pf.files[0]; if(file.size > 2*1024*1024) return alert('รูปเกิน 2MB'); item.image = await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
		item.title = title; item.year = year; item.desc = desc; item.approved = !!document.getElementById('edit-pf-approved').checked;
		saveState(state); alert('บันทึกผลงานแล้ว'); navigate('profile'); render();
	}
}

function renderAdmin(root){
	const session = getSession(); if(!session || session.user.role!=='admin') return navigate('login');
	root.innerHTML = '';
	const c = document.createElement('div'); c.className='card';
	c.innerHTML = `<h2>Admin Panel</h2>
		<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
			<div class="card"><h3>ผู้ใช้</h3><div id="admin-users"></div></div>
			<div class="card"><h3>ข่าว / อาจารย์ / ผลงาน</h3><div id="admin-content"></div></div>
		</div>
	`;
	root.appendChild(c);
	const udiv = document.getElementById('admin-users');
	udiv.innerHTML = '<table><thead><tr><th>id</th><th>username</th><th>role</th><th>การดำเนินการ</th></tr></thead><tbody>'+state.users.map(u=>`<tr><td>${u.id}</td><td>${u.username}</td><td>${u.role}</td><td><button data-id="${u.id}" class="btn-toggleAdmin">สลับสิทธิ์</button></td></tr>`).join('')+'</tbody></table>';
	udiv.querySelectorAll('.btn-toggleAdmin').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const u=state.users.find(x=>x.id===id); u.role = u.role==='admin'?'user':'admin'; saveState(state); render(); });
	const cdiv = document.getElementById('admin-content');
	
	// Add forms for creating new items
	cdiv.innerHTML = `
		<div style="margin-bottom:20px">
			<h4>เพิ่มข่าวใหม่</h4>
			<form id="admin-news-form">
				<label>หัวข้อ<<input id="admin-news-title" required></label>
				<label>รายละเอียด<textarea id="admin-news-body"></textarea></label>
				<label>วันที่<input id="admin-news-date" type="date"></label>
				<label>รูปภาพประกอบ<input id="admin-news-image" type="file" accept="image/*"></label>
				<button type="submit">เพิ่มข่าว</button>
			</form>
		</div>
		<div style="margin-bottom:20px">
			<h4>เพิ่มอาจารย์ใหม่</h4>
			<form id="admin-lec-form">
				<label>ชื่อ<input id="admin-lec-name" required></label>
				<label>ตำแหน่ง<input id="admin-lec-pos"></label>
				<label>ประวัติ<textarea id="admin-lec-bio"></textarea></label>
				<label>รูปโปรไฟล์<input id="admin-lec-image" type="file" accept="image/*"></label>
				<button type="submit">เพิ่มอาจารย์</button>
			</form>
		</div>
		<div style="margin-bottom:20px">
			<h4>เพิ่มผลงานใหม่</h4>
			<form id="admin-pf-form">
				<label>ชื่อผลงาน<input id="admin-pf-title" required></label>
				<label>ปี<input id="admin-pf-year" type="number"></label>
				<label>รายละเอียด<textarea id="admin-pf-desc"></textarea></label>
				<label>รูปประกอบ<input id="admin-pf-image" type="file" accept="image/*"></label>
				<button type="submit">เพิ่มผลงาน</button>
			</form>
		</div>
	`;
	
	// Add form submission handlers
	document.getElementById('admin-news-form').onsubmit = async e => {
		e.preventDefault();
		const title = document.getElementById('admin-news-title').value.trim();
		const body = document.getElementById('admin-news-body').value.trim();
		const date = document.getElementById('admin-news-date').value || new Date().toISOString();
		
		let image = null;
		const imageInput = document.getElementById('admin-news-image');
		if (imageInput && imageInput.files && imageInput.files[0]) {
			const file = imageInput.files[0];
			if (file.size > 2*1024*1024) {
				alert('รูปเกิน 2MB');
				return;
			}
			image = await new Promise((res, rej) => {
				const reader = new FileReader();
				reader.onload = () => res(reader.result);
				reader.onerror = rej;
				reader.readAsDataURL(file);
			});
		}
		
		const id = (state.news.reduce((a,b) => Math.max(a, b.id || 0), 0) || 0) + 1;
		state.news.push({
			id,
			title,
			body,
			date,
			approved: true, // Auto-approve when added by admin
			authorId: session.user.id,
			image
		});
		
		saveState(state);
		alert('เพิ่มข่าวแล้ว');
		render();
	};
	
	document.getElementById('admin-lec-form').onsubmit = async e => {
		e.preventDefault();
		const name = document.getElementById('admin-lec-name').value.trim();
		const pos = document.getElementById('admin-lec-pos').value.trim();
		const bio = document.getElementById('admin-lec-bio').value.trim();
		
		let image = null;
		const imageInput = document.getElementById('admin-lec-image');
		if (imageInput && imageInput.files && imageInput.files[0]) {
			const file = imageInput.files[0];
			if (file.size > 2*1024*1024) {
				alert('รูปเกิน 2MB');
				return;
			}
			image = await new Promise((res, rej) => {
				const reader = new FileReader();
				reader.onload = () => res(reader.result);
				reader.onerror = rej;
				reader.readAsDataURL(file);
			});
		}
		
		const id = (state.lecturers.reduce((a,b) => Math.max(a, b.id || 0), 0) || 0) + 1;
		state.lecturers.push({
			id,
			name,
			pos,
			bio,
			approved: true, // Auto-approve when added by admin
			image
		});
		
		saveState(state);
		alert('เพิ่มอาจารย์แล้ว');
		render();
	};
	
	document.getElementById('admin-pf-form').onsubmit = async e => {
		e.preventDefault();
		const title = document.getElementById('admin-pf-title').value.trim();
		const year = document.getElementById('admin-pf-year').value.trim();
		const desc = document.getElementById('admin-pf-desc').value.trim();
		
		let image = null;
		const imageInput = document.getElementById('admin-pf-image');
		if (imageInput && imageInput.files && imageInput.files[0]) {
			const file = imageInput.files[0];
			if (file.size > 2*1024*1024) {
				alert('รูปเกิน 2MB');
				return;
			}
			image = await new Promise((res, rej) => {
				const reader = new FileReader();
				reader.onload = () => res(reader.result);
				reader.onerror = rej;
				reader.readAsDataURL(file);
			});
		}
		
		const id = (state.portfolios.reduce((a,b) => Math.max(a, b.id || 0), 0) || 0) + 1;
		state.portfolios.push({
			id,
			title,
			year,
			desc,
			approved: true, // Auto-approve when added by admin
			authorId: session.user.id,
			image
		});
		
		saveState(state);
		alert('เพิ่มผลงานแล้ว');
		render();
	};
	
	// Generate news table
	let newsHtml = '<h4>ข่าว</h4>';
	if (state.news.length) {
		newsHtml += '<table><thead><tr><th>หัวข้อ</th><th>อนุมัติ</th><th>การดำเนินการ</th></tr></thead><tbody>';
		state.news.forEach(n => {
			newsHtml += `<tr><td>${n.title}</td><td>${approvedBadge(n.approved)}</td><td><button data-id="${n.id}" class="a-approve">อนุมัติ</button> <button data-id="${n.id}" class="a-edit">แก้ไข</button> <button data-id="${n.id}" class="a-delete">ลบ</button></td></tr>`;
		});
		newsHtml += '</tbody></table>';
	} else {
		newsHtml += '<div class="muted">-</div>';
	}
	cdiv.innerHTML += newsHtml;
	
	// Generate lecturers table
	let lecHtml = '<h4>อาจารย์</h4>';
	if (state.lecturers.length) {
		lecHtml += '<table><thead><tr><th>ชื่อ</th><th>อนุมัติ</th><th>การดำเนินการ</th></tr></thead><tbody>';
		state.lecturers.forEach(l => {
			lecHtml += `<tr><td>${l.name}</td><td>${approvedBadge(l.approved)}</td><td><button data-id="${l.id}" class="l-approve">อนุมัติ</button> <button data-id="${l.id}" class="l-edit">แก้ไข</button> <button data-id="${l.id}" class="l-delete">ลบ</button></td></tr>`;
		});
		lecHtml += '</tbody></table>';
	} else {
		lecHtml += '<div class="muted">-</div>';
	}
	cdiv.innerHTML += lecHtml;
	
	// Generate portfolios table
	let portHtml = '<h4>ผลงาน</h4>';
	if (state.portfolios.length) {
		portHtml += '<table><thead><tr><th>หัวข้อ</th><th>อนุมัติ</th><th>การดำเนินการ</th></tr></thead><tbody>';
		state.portfolios.forEach(p => {
			portHtml += `<tr><td>${p.title}</td><td>${approvedBadge(p.approved)}</td><td><button data-id="${p.id}" class="p-approve">อนุมัติ</button> <button data-id="${p.id}" class="p-edit">แก้ไข</button> <button data-id="${p.id}" class="p-delete">ลบ</button></td></tr>`;
		});
		portHtml += '</tbody></table>';
	} else {
		portHtml += '<div class="muted">-</div>';
	}
	cdiv.innerHTML += portHtml;
	
	cdiv.querySelectorAll('.a-approve').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const r=state.news.find(x=>x.id===id); r.approved=true; saveState(state); render(); });
	cdiv.querySelectorAll('.l-approve').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const r=state.lecturers.find(x=>x.id===id); r.approved=true; saveState(state); render(); });
	cdiv.querySelectorAll('.p-approve').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); const r=state.portfolios.find(x=>x.id===id); r.approved=true; saveState(state); render(); });
	cdiv.querySelectorAll('.a-edit').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); navigate('edit-news',{id}); });
	cdiv.querySelectorAll('.l-edit').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); navigate('edit-lecturer',{id}); });
	cdiv.querySelectorAll('.p-edit').forEach(b=>b.onclick=e=>{ const id=Number(e.target.dataset.id); navigate('edit-portfolio',{id}); });
	
	// Add delete functionality for news
	cdiv.querySelectorAll('.a-delete').forEach(b=>b.onclick=e=>{
		if(!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบข่าวนี้?')) return;
		const id=Number(e.target.dataset.id); 
		state.news = state.news.filter(x=>x.id!==id); 
		saveState(state); 
		render(); 
	});
	
	// Add delete functionality for lecturers
	cdiv.querySelectorAll('.l-delete').forEach(b=>b.onclick=e=>{
		if(!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบข้อมูลอาจารย์นี้?')) return;
		const id=Number(e.target.dataset.id); 
		state.lecturers = state.lecturers.filter(x=>x.id!==id); 
		saveState(state); 
		render(); 
	});
	
	// Add delete functionality for portfolios
	cdiv.querySelectorAll('.p-delete').forEach(b=>b.onclick=e=>{
		if(!confirm('คุณแน่ใจหรือไม่ว่าต้องการลบผลงานนี้?')) return;
		const id=Number(e.target.dataset.id); 
		state.portfolios = state.portfolios.filter(x=>x.id!==id); 
		saveState(state); 
		render(); 
	});
}

// initial render
render();

// --- Quality notes: password encryption, lockout, session clearing implemented client-side for demo ---
// In a real system, do hashing and auth checks on server; do not store secrets in localStorage.
