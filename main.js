// Portfolio scripts: ember background, header, mobile menu, active nav, contact form.
(() => {
    'use strict';

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ───────────────────────────────────────────────
    // Ember particles (slow sparks rising behind the page)
    // ───────────────────────────────────────────────
    const canvas = document.getElementById('bgCanvas');

    if (canvas && !reduceMotion) {
        const ctx = canvas.getContext('2d');
        const COLORS = ['224, 80, 47', '193, 154, 98'];
        let embers = [];
        let w = 0;
        let h = 0;

        const spawn = (anywhere) => ({
            x: Math.random() * w,
            y: anywhere ? Math.random() * h : h + 10,
            r: Math.random() * 1.4 + 0.5,
            vy: Math.random() * 0.35 + 0.12,
            sway: Math.random() * 0.6 + 0.2,
            phase: Math.random() * Math.PI * 2,
            alpha: Math.random() * 0.45 + 0.15,
            color: COLORS[Math.floor(Math.random() * COLORS.length)]
        });

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const count = Math.max(18, Math.min(60, Math.round(w / 28)));
            embers = Array.from({ length: count }, () => spawn(true));
        };

        const frame = (t) => {
            ctx.clearRect(0, 0, w, h);
            for (const e of embers) {
                e.y -= e.vy;
                e.x += Math.sin(t / 1800 + e.phase) * 0.12 * e.sway;
                if (e.y < -10) Object.assign(e, spawn(false));

                const flicker = 0.7 + 0.3 * Math.sin(t / 400 + e.phase);
                ctx.beginPath();
                ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${e.color}, ${e.alpha * flicker})`;
                ctx.fill();
            }
            requestAnimationFrame(frame);
        };

        resize();
        window.addEventListener('resize', resize);
        requestAnimationFrame(frame);
    }

    // ───────────────────────────────────────────────
    // Scroll progress + header state (one rAF-throttled handler)
    // ───────────────────────────────────────────────
    const header = document.getElementById('header');
    const progressBar = document.getElementById('progressBar');
    let ticking = false;

    const onScroll = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
        if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
        if (header) header.classList.toggle('scrolled', window.scrollY > 24);
        ticking = false;
    };

    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(onScroll);
        }
    }, { passive: true });
    onScroll();

    // ───────────────────────────────────────────────
    // Mobile menu
    // ───────────────────────────────────────────────
    const menuBtn = document.getElementById('menuBtn');
    const menu = document.getElementById('fullscreenMenu');

    const setMenu = (open) => {
        if (!menuBtn || !menu) return;
        menu.classList.toggle('active', open);
        menuBtn.classList.toggle('active', open);
        menuBtn.setAttribute('aria-expanded', String(open));
        menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        menu.setAttribute('aria-hidden', String(!open));
        document.body.style.overflow = open ? 'hidden' : '';
    };

    if (menuBtn && menu) {
        menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('active')));
        menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && menu.classList.contains('active')) {
                setMenu(false);
                menuBtn.focus();
            }
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 860) setMenu(false);
        });
    }

    // ───────────────────────────────────────────────
    // Highlight the nav link of the section in view
    // ───────────────────────────────────────────────
    const sections = document.querySelectorAll('main section[id]');
    const navLinks = document.querySelectorAll('.header-nav .nav-item');

    if ('IntersectionObserver' in window && sections.length) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                navLinks.forEach(link => {
                    link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        sections.forEach(section => observer.observe(section));
    }

    // ───────────────────────────────────────────────
    // Contact form
    //  - If data-endpoint is set (e.g. a Formspree URL), the message is posted there.
    //  - Otherwise it opens the visitor's email app with the message pre-filled.
    // ───────────────────────────────────────────────
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');

    const setStatus = (text, type = '') => {
        if (!status) return;
        status.textContent = text;
        status.className = `form-status ${type}`.trim();
    };

    if (form) {
        const fields = form.querySelectorAll('input:not([name="_honey"]), textarea');
        const submitBtn = form.querySelector('button[type="submit"]');
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        fields.forEach(field => field.addEventListener('input', () => field.removeAttribute('aria-invalid')));

        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            const data = Object.fromEntries(new FormData(form));
            const name = (data.name || '').trim();
            const email = (data.email || '').trim();
            const message = (data.message || '').trim();

            fields.forEach(f => f.removeAttribute('aria-invalid'));

            const missing = [...fields].find(f => !f.value.trim());
            if (missing) {
                missing.setAttribute('aria-invalid', 'true');
                missing.focus();
                setStatus('Please fill in every field.', 'error');
                return;
            }
            if (!emailRe.test(email)) {
                const emailField = form.querySelector('#email');
                emailField.setAttribute('aria-invalid', 'true');
                emailField.focus();
                setStatus('Please enter a valid email address.', 'error');
                return;
            }

            const endpoint = (form.dataset.endpoint || '').trim();

            // Spam trap: real visitors never fill the hidden field
            if (data._honey) return;

            const openMailApp = () => {
                const subject = encodeURIComponent(`Project enquiry from ${name}`);
                const body = encodeURIComponent(`${message}\n\n${name}\n${email}`);
                window.location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
            };

            if (endpoint) {
                submitBtn.disabled = true;
                setStatus('Sending your message…');
                try {
                    const res = await fetch(endpoint, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                        body: JSON.stringify({
                            name,
                            email,
                            message,
                            _subject: `Project enquiry from ${name}`,
                            _replyto: email,
                            _template: 'table'
                        })
                    });
                    const result = await res.json().catch(() => ({}));
                    if (!res.ok || result.success === 'false' || result.success === false) {
                        throw new Error(result.message || `Send failed (HTTP ${res.status})`);
                    }
                    form.reset();
                    setStatus('Message sent. I will reply within 24 hours.', 'success');
                } catch (err) {
                    console.error('Contact form:', err.message || err);
                    // Fall back to the visitor's email app so the message is never lost
                    setStatus(`Could not send it from here, opening your email app instead. You can also write to ${form.dataset.email}.`, 'error');
                    openMailApp();
                } finally {
                    submitBtn.disabled = false;
                }
                return;
            }

            openMailApp();
            setStatus(`Opening your email app. If nothing opens, write to ${form.dataset.email}.`, 'success');
        });
    }

    // ───────────────────────────────────────────────
    // Scroll reveal (staggered inside each group, once)
    // ───────────────────────────────────────────────
    const revealEls = document.querySelectorAll('.reveal');

    if (reduceMotion || !('IntersectionObserver' in window)) {
        revealEls.forEach(el => el.classList.add('in'));
    } else {
        const revealObs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const siblings = [...entry.target.parentElement.children].filter(c => c.classList.contains('reveal'));
                const index = Math.max(0, siblings.indexOf(entry.target));
                entry.target.style.setProperty('--stagger', `${Math.min(index, 4) * 0.09}s`);
                entry.target.classList.add('in');
                revealObs.unobserve(entry.target);
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealEls.forEach(el => revealObs.observe(el));
    }

    // ───────────────────────────────────────────────
    // Count-up for the numbers in About
    // ───────────────────────────────────────────────
    const counters = document.querySelectorAll('[data-count]');

    const runCounter = (el) => {
        const target = parseInt(el.dataset.count, 10);
        const suffix = el.dataset.suffix || '+';
        if (reduceMotion) { el.textContent = target + suffix; return; }
        const duration = 1200;
        const start = performance.now();
        const step = (now) => {
            const t = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    if ('IntersectionObserver' in window) {
        const countObs = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                runCounter(entry.target);
                countObs.unobserve(entry.target);
            });
        }, { threshold: 0.6 });
        counters.forEach(el => countObs.observe(el));
    }

    // ───────────────────────────────────────────────
    // Emblem follows the pointer a little (desktop only)
    // ───────────────────────────────────────────────
    const emblem = document.querySelector('.hero-emblem');

    if (emblem && !reduceMotion && window.matchMedia('(hover: hover) and (min-width: 861px)').matches) {
        const img = emblem.querySelector('img');
        window.addEventListener('mousemove', (e) => {
            const x = (e.clientX / window.innerWidth - 0.5) * 2;
            const y = (e.clientY / window.innerHeight - 0.5) * 2;
            img.style.setProperty('--tx', `${x * 10}px`);
            img.style.setProperty('--ty', `${y * 10}px`);
            img.style.setProperty('--rot', `${x * 1.5}deg`);
        }, { passive: true });
    }

    // Footer year
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();
})();
