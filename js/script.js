/* ============================================================
   EGOS · Medicina Estética
   Los datos del consultorio se editan en index.html (window.EGOS)
   ============================================================ */
(() => {
    const cfg = window.EGOS || {};
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

    /*========== menú móvil ==========*/
    const menuBtn = $('#menu-icon');
    const navbar = $('.navbar');

    function setMenu(open) {
        navbar.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.querySelector('i').className = open ? 'bx bx-x' : 'bx bx-menu';
    }

    menuBtn.addEventListener('click', () => setMenu(!navbar.classList.contains('active')));
    $$('.navbar a').forEach(a => a.addEventListener('click', () => setMenu(false)));

    /*========== barra superior y enlace activo al hacer scroll ==========*/
    const header = $('.header');
    const navLinks = $$('.navbar a[href^="#"]');
    const spySections = navLinks
        .map(a => document.getElementById(a.getAttribute('href').slice(1)))
        .filter(Boolean);

    function onScroll() {
        const y = window.scrollY;
        let current = null;

        spySections.forEach(sec => {
            if (y >= sec.offsetTop - 160) current = sec.id;
        });

        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
        header.classList.toggle('sticky', y > 60);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /*========== tema claro / oscuro (se recuerda la elección) ==========*/
    const darkBtn = $('#darkMode-icon');

    function setDark(on) {
        document.body.classList.toggle('dark-mode', on);
        darkBtn.querySelector('i').className = on ? 'bx bx-sun' : 'bx bx-moon';
        try { localStorage.setItem('egos-dark', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
    }

    try { if (localStorage.getItem('egos-dark') === '1') setDark(true); } catch (e) { /* sin almacenamiento */ }
    darkBtn.addEventListener('click', () => setDark(!document.body.classList.contains('dark-mode')));

    /*========== comparador antes / después ==========*/
    $$('.ba').forEach(ba => {
        const range = $('input[type="range"]', ba);
        const update = () => ba.style.setProperty('--pos', range.value + '%');
        range.addEventListener('input', update);
        update();
    });

    /*========== reservar desde un tratamiento ==========*/
    document.addEventListener('click', e => {
        const link = e.target.closest('[data-service]');
        const select = $('#b-service');
        if (!link || !select) return;
        select.value = link.dataset.service;
    });

    /*========== enlaces de WhatsApp y mapa (salen de window.EGOS) ==========*/
    const wa = cfg.whatsapp || '59170000000';
    $$('[data-wa]').forEach(a => {
        const text = encodeURIComponent('Hola, quisiera información sobre sus tratamientos.');
        a.href = `https://wa.me/${wa}?text=${text}`;
    });

    if (cfg.address) {
        $$('[data-address]').forEach(el => { el.textContent = cfg.address; });
    }
    $$('[data-maps]').forEach(a => {
        a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cfg.address || '');
    });

    /*========== recorrido lateral (reutilizable) ==========
       La sección se fija y el scroll vertical desplaza la fila de lado
       (hacia abajo: izquierda a derecha; hacia arriba: al revés).
       Si la pantalla es baja o se prefiere menos movimiento, queda una fila
       que se desliza a mano. Sirve para cualquier sección que tenga
       .hscroll-viewport > .hscroll-track dentro de .services-pin o .process-pin. */
    function createHScroll(section, options = {}) {
        if (!section) return null;
        const pin = $('.services-pin, .process-pin', section);
        const viewport = $('.hscroll-viewport', section);
        const track = $('.hscroll-track', section);
        if (!pin || !viewport || !track) return null;

        const bar = $('.hscroll-progress span', section);
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
        // pausas: tramos extra de scroll con la sección fija, en fracción de la altura de pantalla.
        // holdStart = antes de que empiece el recorrido; holdEnd = después de que termina.
        // Así el cambio de sección es suave tanto al bajar como al subir.
        const holdStart = options.holdStart != null ? options.holdStart : (options.hold || 0);
        const holdEnd = options.holdEnd != null ? options.holdEnd : (options.hold || 0);

        let pinned = false;
        let maxShift = 0;
        let startPx = 0;
        let ticking = false;
        let lastW = window.innerWidth;
        let lastH = window.innerHeight;

        const setBar = p => { if (bar) bar.style.transform = `scaleX(${p})`; };

        function syncFallbackBar() {
            if (pinned) return;
            const max = viewport.scrollWidth - viewport.clientWidth;
            setBar(max > 0 ? Math.min(1, viewport.scrollLeft / max) : 0);
        }

        function update() {
            ticking = false;
            if (!pinned) { track.style.transform = ''; return; }
            const top = section.getBoundingClientRect().top;
            const p = maxShift > 0 ? Math.min(1, Math.max(0, (-top - startPx) / maxShift)) : 0;
            track.style.transform = `translate3d(${-p * maxShift}px, 0, 0)`;
            setBar(p);
        }

        function measure() {
            const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;

            // medir en estado natural (sin fijar)
            section.classList.remove('is-pinned', 'compact');
            section.style.removeProperty('--shift');
            track.style.transform = '';

            // si no cabe en la altura de la pantalla, se prueba en modo compacto
            // en celular, la barra fija inferior ocupa unos 7,5 rem
            const bottomBar = window.innerWidth <= 768 ? 7.5 * rem : 0;
            let fits = pin.offsetHeight + 12 * rem + bottomBar <= window.innerHeight;
            if (!fits) {
                section.classList.add('compact');
                fits = pin.offsetHeight + 10 * rem + bottomBar <= window.innerHeight;
            }

            const cs = getComputedStyle(viewport);
            const visible = viewport.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            maxShift = Math.max(0, track.scrollWidth - visible);

            pinned = fits && maxShift > 0 && !reduce.matches;
            if (pinned) {
                viewport.scrollLeft = 0;
                startPx = holdStart * window.innerHeight;
                section.style.setProperty('--shift', (startPx + maxShift + holdEnd * window.innerHeight) + 'px');
                section.classList.add('is-pinned');
            } else {
                section.classList.remove('compact'); // la fila manual conserva el tamaño normal
            }
            update();
            syncFallbackBar();
        }

        window.addEventListener('scroll', () => {
            if (!ticking) { ticking = true; requestAnimationFrame(update); }
        }, { passive: true });

        // si el navegador desplaza la fila por su cuenta (foco, arrastre), se corrige
        viewport.addEventListener('scroll', () => {
            if (pinned) viewport.scrollLeft = 0; else syncFallbackBar();
        }, { passive: true });

        let resizeTimer;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => {
                // en celular la barra del navegador cambia la altura: se ignora si es poco
                if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 120) return;
                lastW = window.innerWidth;
                lastH = window.innerHeight;
                measure();
            }, 150);
        });
        window.addEventListener('load', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        if (reduce.addEventListener) reduce.addEventListener('change', measure);

        // teclado: al enfocar un elemento fuera de vista, se lleva a la vista
        track.addEventListener('focusin', e => {
            const item = e.target.closest('.services-box, .step');
            if (!item) return;
            viewport.scrollLeft = 0;
            if (!pinned) return;

            const vr = viewport.getBoundingClientRect();
            const ir = item.getBoundingClientRect();
            if (ir.left >= vr.left && ir.right <= vr.right) return;

            const shift = Math.min(maxShift, Math.max(0, item.offsetLeft));
            const sectionTop = section.getBoundingClientRect().top + window.scrollY;
            window.scrollTo({ top: sectionTop + startPx + shift, behavior: 'instant' });
        });

        measure();
        return { measure, isPinned: () => pinned };
    }

    /*========== tratamientos: recorrido lateral + filtro por categoría ==========*/
    (() => {
        const section = $('#services');
        const hs = createHScroll(section, { hold: 0.5 });
        if (!hs) return;

        const viewport = $('.hscroll-viewport', section);
        const track = $('.hscroll-track', section);
        const chips = $$('.chip', section);
        const cards = $$('.services-box', track);
        const status = $('.filter-status', section);

        function applyFilter(f) {
            const wasPinned = hs.isPinned();
            let n = 0;

            cards.forEach(card => {
                const show = f === 'todos' || card.dataset.cat.split(' ').includes(f);
                card.hidden = !show;
                if (show) n++;
            });

            chips.forEach(chip => {
                const on = chip.dataset.filter === f;
                chip.classList.toggle('active', on);
                chip.setAttribute('aria-pressed', String(on));
            });

            if (status) status.textContent = n + (n === 1 ? ' tratamiento' : ' tratamientos');

            // la fila vuelve al inicio
            const top = section.getBoundingClientRect().top + window.scrollY;
            if (wasPinned && window.scrollY > top) window.scrollTo({ top, left: 0, behavior: 'instant' });
            viewport.scrollLeft = 0;

            hs.measure();

            cards.filter(c => !c.hidden).forEach(c => {
                c.classList.remove('card-in');
                void c.offsetWidth;
                c.classList.add('card-in');
            });
        }

        chips.forEach(chip => chip.addEventListener('click', () => applyFilter(chip.dataset.filter)));
    })();

    /*========== tu experiencia: pasos con recorrido lateral ==========*/
    createHScroll($('#process'), { hold: 0.5 });

    /*========== barra inferior en celular (se oculta al llegar a las citas) ==========*/
    const mobileCta = $('#mobileCta');
    const bookingSection = $('#booking');
    if (mobileCta && bookingSection && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            mobileCta.classList.toggle('is-hidden', entry.isIntersecting);
        }, { threshold: 0.15 }).observe(bookingSection);
    }

    /*========== mapa y datos para Google (solo con datos reales en window.EGOS) ==========*/
    const addressIsPlaceholder = !cfg.address || /Dirección del consultorio/i.test(cfg.address);
    const whatsappIsPlaceholder = wa === '59170000000';

    const mapBox = $('#mapEmbed');
    if (mapBox && !addressIsPlaceholder) {
        const frame = document.createElement('iframe');
        frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(cfg.address) + '&output=embed';
        frame.title = 'Mapa de ubicación de ' + (cfg.clinicName || 'el consultorio');
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer-when-downgrade';
        mapBox.appendChild(frame);
        mapBox.hidden = false;
    }

    if (!addressIsPlaceholder && !whatsappIsPlaceholder) {
        const meta = $('meta[name="description"]');
        const data = {
            '@context': 'https://schema.org',
            '@type': 'MedicalBusiness',
            name: cfg.clinicName || document.title,
            description: meta ? meta.content : undefined,
            telephone: '+' + wa,
            address: { '@type': 'PostalAddress', streetAddress: cfg.address }
        };
        if (Array.isArray(cfg.hours) && cfg.hours.length) data.openingHours = cfg.hours;
        if (cfg.url) {
            data.url = cfg.url;
            try { data.image = new URL('images/logo.png', cfg.url).href; } catch (e) { /* url inválida */ }
        }
        const ld = document.createElement('script');
        ld.type = 'application/ld+json';
        ld.textContent = JSON.stringify(data);
        document.head.appendChild(ld);
    }

    /*========== barra de desplazamiento propia (solo con mouse) ==========
       La barra nativa se oculta; esta aparece al acercar el mouse al borde derecho
       y desaparece al alejarlo. Se puede arrastrar y hacer clic en el riel. */
    (() => {
        if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

        const root = document.documentElement;
        const bar = document.createElement('div');
        bar.className = 'page-scroll';
        bar.setAttribute('aria-hidden', 'true');
        bar.innerHTML = '<div class="page-scroll-rail"><div class="page-scroll-thumb"></div></div>';
        document.body.appendChild(bar);

        const rail = bar.firstElementChild;
        const thumb = rail.firstElementChild;
        root.classList.add('has-custom-scroll');

        const EDGE = 28; // ancho de la zona del borde derecho, en px (igual que la barra en CSS)
        let hideTimer;
        let dragging = false;
        let dragOffset = 0;
        let ticking = false;

        function metrics() {
            const viewH = window.innerHeight;
            const docH = root.scrollHeight;
            const railH = rail.clientHeight;
            const thumbH = Math.max(48, Math.round(railH * (viewH / docH)));
            return {
                viewH, docH, thumbH,
                maxScroll: Math.max(1, docH - viewH),
                maxThumb: Math.max(1, railH - thumbH)
            };
        }

        function update() {
            ticking = false;
            const noScroll = root.scrollHeight <= window.innerHeight + 1;
            bar.classList.toggle('no-scroll', noScroll);
            if (noScroll) return;

            const m = metrics();
            thumb.style.height = m.thumbH + 'px';
            thumb.style.transform = `translateY(${(window.scrollY / m.maxScroll) * m.maxThumb}px)`;
        }

        const schedule = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule);
        // las secciones fijadas y el filtro cambian la altura de la página
        if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
        schedule();

        const show = () => { clearTimeout(hideTimer); bar.classList.add('show'); };
        const hideSoon = ms => {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                if (!dragging && !bar.matches(':hover')) bar.classList.remove('show');
            }, ms);
        };

        document.addEventListener('mousemove', e => {
            if (dragging) return;
            if (e.clientX >= window.innerWidth - EDGE) show();
            else if (bar.classList.contains('show')) hideSoon(500);
        }, { passive: true });

        root.addEventListener('mouseleave', () => { if (!dragging) hideSoon(250); });

        const scrollToThumbTop = (y, behavior) => {
            const m = metrics();
            const clamped = Math.min(m.maxThumb, Math.max(0, y));
            window.scrollTo({ top: (clamped / m.maxThumb) * m.maxScroll, behavior });
        };

        // toda la franja es "agarrable": sobre el control arrastra; en otro punto del riel salta allí
        bar.addEventListener('pointerdown', e => {
            e.preventDefault();
            const t = thumb.getBoundingClientRect();
            if (e.clientY >= t.top && e.clientY <= t.bottom) {
                dragging = true;
                bar.classList.add('dragging');
                show();
                dragOffset = e.clientY - t.top;
                bar.setPointerCapture(e.pointerId);
            } else {
                const m = metrics();
                scrollToThumbTop(e.clientY - rail.getBoundingClientRect().top - m.thumbH / 2, 'smooth');
            }
        });

        bar.addEventListener('pointermove', e => {
            if (!dragging) return;
            scrollToThumbTop(e.clientY - rail.getBoundingClientRect().top - dragOffset, 'instant');
        });

        const endDrag = e => {
            if (!dragging) return;
            dragging = false;
            bar.classList.remove('dragging');
            try { bar.releasePointerCapture(e.pointerId); } catch (err) { /* ya liberado */ }
            hideSoon(800);
        };
        bar.addEventListener('pointerup', endDrag);
        bar.addEventListener('pointercancel', endDrag);
    })();

    /*========== testimonios (swiper) ==========*/
    if (typeof Swiper !== 'undefined') {
        new Swiper('.mySwiper', {
            slidesPerView: 1,
            spaceBetween: 40,
            loop: true,
            grabCursor: true,
            autoplay: { delay: 6000, disableOnInteraction: false },
            pagination: { el: '.swiper-pagination', clickable: true },
            navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' }
        });
    }

    /*========== animaciones al hacer scroll ==========*/
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (typeof ScrollReveal !== 'undefined' && !reduce) {
        const sr = ScrollReveal({ distance: '40px', duration: 1100, delay: 100, easing: 'ease-out' });

        sr.reveal('.home-content', { origin: 'left' });
        sr.reveal('.section-head', { origin: 'top' });
        sr.reveal('.about-img', { origin: 'left' });
        sr.reveal('.about-content', { origin: 'right' });
        // (la fila de tratamientos no se anima aquí: ya tiene su propio movimiento)
        sr.reveal('.ba-grid, .team-grid, .faq-list, .testimonial-wrapper, .booking-wrapper', { origin: 'bottom' });
    }
})();
