// كنز العلم - منصة تعليمية لكل المراحل
// JavaScript Functionality

// =============================================
// CONFIGURATION
// =============================================

// Social Media Links (احتياطيًا لو أردت استخدامها برمجيًا)
const SOCIAL_LINKS = {
  facebook1: 'https://web.facebook.com/asalaltamuz2019',
  facebook2: 'https://web.facebook.com/profile.php?id=100070253529142',
  youtube:   'https://www.youtube.com/@TeacherMohammadahmadalshloul',
  whatsapp:  'https://wa.me/962790245645',
  developer: 'https://wa.me/962790986908'
};

// Unlock Codes
const CODES = {
  'financial-u2': 'KARAM-2025',
  'digital-u2'  : 'ADAM-2025'
};

// Default Stage
const DEFAULT_STAGE = 'secondary';

// =============================================
// GLOBALS
// =============================================
let currentVideo = null;
let currentUnit = null;
let watchProgress = {};

// =============================================
// INIT
// =============================================
document.addEventListener('DOMContentLoaded', () => {
  initMobileMenu();
  initDropdowns();
  initCourseFilters();
  initPlaylist();
  initModals();
  loadWatchProgress();
  initWhatsAppForm();
  initStageCards();
  animateOnScroll();

  // page specific
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  switch(currentPage){
    case 'index.html':   initHomePage(); break;
    case 'courses.html': initCoursesPage(); break;
    case 'course-financial.html':
    case 'course-digital.html': initCoursePage(); break;
    case 'teacher.html': initTeacherPage(); break;
    case 'contact.html': initContactPage(); break;
  }
});

// =============================================
// MOBILE MENU
// =============================================
function initMobileMenu(){
  const mobileToggle = document.querySelector('.mobile-menu-toggle');
  const navMenu = document.querySelector('.nav-menu');
  if(!mobileToggle || !navMenu) return;

  mobileToggle.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    mobileToggle.textContent = navMenu.classList.contains('active') ? '✕' : '☰';
  });
}

// =============================================
// DROPDOWNS (hover + tap)
// =============================================
function initDropdowns(){
  const dropdowns = document.querySelectorAll('.dropdown');

  dropdowns.forEach(dd => {
    const btn = dd.querySelector('.dropbtn');
    if(!btn) return;

    // فتح/إغلاق باللمس (الموبايل)
    btn.addEventListener('click', (e)=>{
      e.preventDefault(); e.stopPropagation();
      dropdowns.forEach(x=>{ if(x!==dd) x.classList.remove('active'); });
      dd.classList.toggle('active');
    });
  });

  // إغلاق بالنقر خارج
  document.addEventListener('click', ()=> dropdowns.forEach(d=>d.classList.remove('active')));
}

// =============================================
// STAGE CARDS
// =============================================
function initStageCards(){
  const stageCards = document.querySelectorAll('.stage-card');
  stageCards.forEach(card=>{
    card.addEventListener('click', ()=>{
      const stage = card.dataset.stage;
      if(!stage) return;
      stageCards.forEach(c=>c.classList.remove('active'));
      card.classList.add('active');
      localStorage.setItem('selectedStage', stage);
      window.location.href = `courses.html?stage=${stage}`;
    });
  });

  // set default selected
  const defaultCard = document.querySelector(`[data-stage="${DEFAULT_STAGE}"]`);
  if(defaultCard) defaultCard.classList.add('active');
}

// =============================================
// COURSE FILTERS
// =============================================
function initCourseFilters(){
  const selects = document.querySelectorAll('.filter-group select');
  const cards   = document.querySelectorAll('.course-card');
  if(!selects.length || !cards.length) return;

  const urlParams   = new URLSearchParams(window.location.search);
  const stageFilter = urlParams.get('stage') || localStorage.getItem('selectedStage') || DEFAULT_STAGE;

  const stageSelect = document.querySelector('select[name="stage"]');
  if(stageSelect) stageSelect.value = stageFilter;

  selects.forEach(sel => sel.addEventListener('change', applyFilters));
  applyFilters();

  function applyFilters(){
    const stage   = document.querySelector('select[name="stage"]')?.value || '';
    const grade   = document.querySelector('select[name="grade"]')?.value || '';
    const subject = document.querySelector('select[name="subject"]')?.value || '';
    const term    = document.querySelector('select[name="term"]')?.value || '';

    cards.forEach(card=>{
      const cStage   = card.dataset.stage   || '';
      const cGrade   = card.dataset.grade   || '';
      const cSubject = card.dataset.subject || '';
      const cTerm    = card.dataset.term    || '';

      const ok = (!stage   || cStage   === stage)
              && (!grade   || cGrade   === grade)
              && (!subject || cSubject === subject)
              && (!term    || cTerm    === term);

      card.style.display = ok ? 'block' : 'none';
      if(ok) card.classList.add('fade-in');
    });
  }
}

// =============================================
// DEDUPE SECONDARY SUBJECTS (keeps one per subject)
// =============================================
function dedupeSecondarySubjects(){
  try{
    const cards = Array.from(document.querySelectorAll('.course-card[data-stage="secondary"]'));
    if(!cards.length) return;
    const seen = new Set();
    cards.forEach(card=>{
      const subj = (card.dataset && card.dataset.subject) ? card.dataset.subject : card.getAttribute('data-subject');
      if(!subj) return;
      const key = String(subj).toLowerCase();
      if(seen.has(key)) card.remove(); else seen.add(key);
    });
  }catch(e){}
}

// =============================================
// PLAYLIST & VIDEO PLAYER
// =============================================
function initPlaylist(){
  const unitHeaders = document.querySelectorAll('.unit-header');
  const lessonItems = document.querySelectorAll('.lesson-item');

  unitHeaders.forEach(h=>h.addEventListener('click', ()=> h.parentElement.classList.toggle('active')));

  lessonItems.forEach(item=>{
    item.addEventListener('click', ()=>{
      const videoId = item.dataset.videoId;
      const lessonId= item.dataset.lessonId;
      const isLocked= item.dataset.locked === 'true';

      if(isLocked){ unlockContent(lessonId, item); return; }
      if(videoId){
        loadVideo(videoId, lessonId);
        setActiveLesson(item);
      }
    });
  });

  const first = document.querySelector('.lesson-item:not([data-locked="true"])');
  if(first) first.click();
}

function loadVideo(videoId, lessonId){
  const iframe = document.querySelector('.video-container iframe');
  if(!iframe) return;
  iframe.src = `https://www.youtube.com/embed/${videoId}`;
  currentVideo = videoId; currentUnit = lessonId;
  markAsWatched(lessonId); updateProgress();
}

function setActiveLesson(active){
  document.querySelectorAll('.lesson-item').forEach(x=>x.classList.remove('active','next'));
  active.classList.add('active');
  const next = active.nextElementSibling;
  if(next && next.classList.contains('lesson-item')) next.classList.add('next');
}

function markAsWatched(id){
  if(!id || watchProgress[id]) return;
  watchProgress[id] = { watched: true, timestamp: new Date().toISOString() };
  localStorage.setItem('watchProgress', JSON.stringify(watchProgress));
  const el = document.querySelector(`[data-lesson-id="${id}"] .lesson-status`);
  if(el){ el.textContent = '✓'; el.style.color = '#25D366'; }
}

function updateProgress(){
  const total   = document.querySelectorAll('.lesson-item:not([data-locked="true"])').length;
  const watched = Object.keys(watchProgress).filter(k => watchProgress[k].watched).length;
  const pct = total ? (watched/total)*100 : 0;
  const bar = document.querySelector('.progress-fill');
  if(bar) bar.style.width = `${pct}%`;
}

function loadWatchProgress(){
  const saved = localStorage.getItem('watchProgress');
  if(!saved) return;
  watchProgress = JSON.parse(saved);
  Object.keys(watchProgress).forEach(id=>{
    if(watchProgress[id].watched){
      const el = document.querySelector(`[data-lesson-id="${id}"] .lesson-status`);
      if(el){ el.textContent = '✓'; el.style.color = '#25D366'; }
    }
  });
}

// =============================================
// UNLOCK CONTENT
// =============================================
function unlockContent(contentId, element){
  const input = prompt('أدخل كود الفتح:');
  if(!input) return;
  const ok = (input.trim() === (CODES[contentId] || ''));
  if(ok){
    localStorage.setItem(`unlocked_${contentId}`, 'true');
    element.dataset.locked = 'false';
    const s = element.querySelector('.lesson-status'); if(s){ s.textContent='مفتوح'; s.style.color='#25D366'; }
    showToast('تم فتح المحتوى بنجاح!');
    const videoId = element.dataset.videoId;
    if(videoId){ loadVideo(videoId, contentId); setActiveLesson(element); }
  }else{
    showToast('كود غير صحيح، حاول مرة أخرى', 'error');
  }
}

// =============================================
// PDF VIEWER + MODALS
// =============================================
function showPdf(url, title='عرض الملف'){
  const modal = document.getElementById('pdfModal');
  const titleEl = document.querySelector('.modal-title');
  const frame = document.querySelector('.viewer-frame');
  if(!modal || !titleEl || !frame) return;
  titleEl.textContent = title;
  frame.src = url;
  modal.style.display = 'block';
  document.body.style.overflow = 'hidden';
}
function downloadPdf(url){ const a=document.createElement('a'); a.href=url; a.download=url.split('/').pop(); a.click(); }
function openPdfInNewTab(url){ window.open(url,'_blank'); }
function openPdfFullscreen(){ document.querySelector('.viewer-frame')?.requestFullscreen?.(); }

function initModals(){
  const modal = document.getElementById('pdfModal');
  const closeBtn = document.querySelector('.close');
  if(!modal || !closeBtn) return;

  closeBtn.addEventListener('click', closeModal);
  window.addEventListener('click', e=>{ if(e.target===modal) closeModal(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeModal(); });
}
function closeModal(){
  const modal = document.getElementById('pdfModal');
  const frame = document.querySelector('.viewer-frame');
  if(modal){ modal.style.display='none'; document.body.style.overflow='auto'; }
  if(frame){ frame.src=''; }
}

// =============================================
// WHATSAPP FORM
// =============================================
function initWhatsAppForm(){
  const form = document.getElementById('whatsappForm');
  if(!form) return;
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const name = document.getElementById('name').value;
    const stage= document.getElementById('stage').value;
    const msg  = document.getElementById('message').value;
    const text = `مرحباً، اسمي ${name} من مرحلة ${stage}. ${msg}`;
    const url  = `https://wa.me/962790245645?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  });
}

// =============================================
// TOAST
// =============================================
function showToast(message, type='success'){
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = message;
  if(type==='error') t.style.background = '#ff4444';
  document.body.appendChild(t);
  setTimeout(()=> t.classList.add('show'), 100);
  setTimeout(()=>{
    t.classList.remove('show');
    setTimeout(()=> document.body.removeChild(t), 300);
  }, 3000);
}

// =============================================
// ANIMATIONS
// =============================================
function animateOnScroll(){
  const io = new IntersectionObserver((entries)=>{
    entries.forEach(en=>{ if(en.isIntersecting) en.target.classList.add('fade-in'); });
  }, { threshold: .1 });
  document.querySelectorAll('.card, .stage-card, .subject-card, .course-card').forEach(el=> io.observe(el));
}

// =============================================
// PAGE HOOKS
// =============================================
function initHomePage(){ /* home specific */ }
function initCoursesPage(){
  dedupeSecondarySubjects();   // ← إبقاء مادة واحدة لكل subject في الثانوية
  /* courses specific */ 
}
function initCoursePage(){ /* course specific */ }
function initTeacherPage(){ /* teacher specific */ }
function initContactPage(){ /* contact specific */ }

// =============================================
// UTILS
// =============================================
function isUnlocked(id){ return localStorage.getItem(`unlocked_${id}`)==='true'; }
function getUrlParameter(name){ return new URLSearchParams(window.location.search).get(name); }
function formatDateArabic(d){ return new Date(d).toLocaleDateString('ar-SA', {year:'numeric',month:'long',day:'numeric'}); }
function copyToClipboard(text){ navigator.clipboard.writeText(text).then(()=>showToast('تم النسخ إلى الحافظة')).catch(()=>showToast('فشل النسخ إلى الحافظة','error')); }
