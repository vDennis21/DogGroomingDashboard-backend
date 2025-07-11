// Generic AJAX navigation handler for links with the class "ajax-link".
// Ensures smooth content replacement, loader overlay and history support.

document.addEventListener('DOMContentLoaded', () => {
    if (window.__navigationInitDone) return; // Prevent double init when synthetic DOMContentLoaded dispatched
    window.__navigationInitDone = true;
    const mainContent = document.querySelector('main.main-content');
    const loader = document.getElementById('pageLoader');

    if (!mainContent) return; // Safety check

    function showLoader() {
        if (loader) loader.style.display = 'flex';
    }

    function hideLoader() {
        if (loader) loader.style.display = 'none';
    }

    function fadeOut() {
        mainContent.classList.add('fade-out');
    }

    function fadeIn() {
        mainContent.classList.remove('fade-out');
        mainContent.classList.add('fade-in');
        // Remove fade-in class after animation ends
        const duration = parseFloat(getComputedStyle(document.documentElement)
            .getPropertyValue('--page-transition-duration')) || 300;
        setTimeout(() => mainContent.classList.remove('fade-in'), duration);
    }

    function updateActiveSidebar(pathname) {
        updateSubtitle(pathname);
        const links = document.querySelectorAll('.sidebar-menu-link');
        links.forEach(l => l.classList.remove('active'));
        const match = Array.from(links).find(l => {
            let linkPath;
            try {
                linkPath = new URL(l.getAttribute('href'), location.origin).pathname;
            } catch {
                return false;
            }
            return linkPath === pathname;
        });
        if (match) match.classList.add('active');
    }

    // Update header subtitle based on current path
    function updateSubtitle(pathname){
        const subtitleEl = document.querySelector('.brand-dashboard-title');
        if(!subtitleEl) return;
        // Normalize pathname (remove trailing slash)
        if(pathname.length>1 && pathname.endsWith('/')) pathname = pathname.slice(0,-1);
        // Get sidebar labels mapping
        let label = 'Dashboard';
        const link = Array.from(document.querySelectorAll('.sidebar-menu-link')).find(l=>{
            try{
                return new URL(l.getAttribute('href'), location.origin).pathname.replace(/\/$/,'') === pathname;
            }catch{ return false; }
        });
        if(link){
            const span = link.querySelector('.sidebar-label');
            if(span){
                const text = span.textContent.trim();
                if(text && text!=='Home'){
                    label = `Dashboard > ${text}`;
                }
            }
        }
        subtitleEl.textContent = label;
    }

    // Run on initial load
    updateSubtitle(location.pathname);

    let isNavigating = false;

    function loadPage(url, pushState = true) {
        // Prevent concurrent navigations (e.g., user spam-clicking links)
        if (isNavigating) return;
        isNavigating = true;
        showLoader();
        // Capture existing page-specific assets so we can remove them AFTER the next page is ready
        const oldPageAssets = Array.from(document.querySelectorAll('link[data-ajax-page], style[data-ajax-page], script[data-ajax-page]'));
        // NOTE: Do NOT remove them yet to avoid a flash of unstyled content (FOUC).
        fadeOut();

        fetch(url, {
            headers: {
                // Let the server know it's an AJAX request (optional, useful for later)
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
            .then(response => response.text())
            .then(html => {
                const parser = new DOMParser();
                const doc = parser.parseFromString(html, 'text/html');

                // Inject any new page-specific stylesheets not already present
                // Inject external stylesheets and wait for them to load
                const styleLoadPromises = [];
                doc.querySelectorAll('link[rel="stylesheet"]').forEach(styleLink => {
                    const href = styleLink.getAttribute('href');
                    if (href && !document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
                        const clone = styleLink.cloneNode(true);
                        clone.setAttribute('data-ajax-page', '');
                        styleLoadPromises.push(new Promise(res => {
                            clone.onload = res;
                            clone.onerror = res; // still resolve on error to avoid hang
                        }));
                        document.head.appendChild(clone);
                    }
                });

                // Inject inline <style> blocks (page-specific CSS) – always clone so that
                // the next page keeps its own styles even if the previous page had identical CSS.
                doc.querySelectorAll('style').forEach(styleTag => {
                    const clone = styleTag.cloneNode(true);
                    clone.setAttribute('data-ajax-page', '');
                    document.head.appendChild(clone);
                });

                const newMain = doc.querySelector('main.main-content');
                if (newMain) {
                    mainContent.innerHTML = newMain.innerHTML;
                }
                // Inject external scripts once and wait for them to load
                const scriptLoadPromises = [];
                doc.querySelectorAll('script[src]').forEach(ext => {
                    const src = ext.getAttribute('src');
                    if (src && !document.querySelector(`script[src="${src}"]`)) {
                        const s = document.createElement('script');
                        s.src = src;
                        s.setAttribute('data-ajax-page', '');
                        // Resolve the promise when the script finishes loading (or errors)
                        scriptLoadPromises.push(new Promise(res => {
                            s.onload = res;
                            s.onerror = res;
                        }));
                        document.body.appendChild(s);
                    }
                });

                // Wait for both stylesheets and scripts to finish loading
                Promise.all([...styleLoadPromises, ...scriptLoadPromises]).then(() => {
                    // Execute inline <script> blocks (page-specific init) AFTER deps are ready
                    doc.querySelectorAll('script:not([src])').forEach(inline => {
                        // Skip Django template tags or empty

                        if (inline.textContent) {
                            try { new Function(inline.textContent)(); } catch (e) { console.error('Inline script error', e); }
                        }
                    });

                    document.title = doc.title;
                    if (pushState) {
                        history.pushState({}, '', url);
                    }
                    // Build sets of stylesheets and script srcs required by the NEW page
                    const requiredStyleHrefs = new Set(
                        Array.from(doc.querySelectorAll('link[rel="stylesheet"]')).map(l => l.getAttribute('href'))
                    );
                    const requiredScriptSrcs = new Set(
                        Array.from(doc.querySelectorAll('script[src]')).map(s => s.getAttribute('src'))
                    );

                    // Now that all new assets are loaded, remove ONLY the previous page-specific assets
                    // that are NOT required anymore. This prevents us from accidentally removing shared
                    // CSS/JS used by multiple pages.
                    oldPageAssets.forEach(el => {
                        if (el.tagName === 'LINK' && el.getAttribute('rel') === 'stylesheet') {
                            const href = el.getAttribute('href');
                            if (requiredStyleHrefs.has(href)) return; // keep shared stylesheet
                        }
                        if (el.tagName === 'SCRIPT' && el.getAttribute('src')) {
                            const src = el.getAttribute('src');
                            if (requiredScriptSrcs.has(src)) return; // keep shared script
                        }
                        // safe to remove
                        el.remove();
                    });

                    fadeIn();
                    updateActiveSidebar(new URL(url, location.origin).pathname);

                    // Signal that the DOM is ready for page-specific scripts
                    if (document.readyState === 'complete' || document.readyState === 'interactive') {
                        document.dispatchEvent(new Event('DOMContentLoaded'));
                    // Optionally trigger custom event for page ready
                    document.dispatchEvent(new Event('ajaxPageReady'));
                    }

                    // Navigation completed
                    hideLoader();
                    isNavigating = false;
                });
            })
            .catch(err => {
                console.error('Navigation error:', err);
                hideLoader();
                isNavigating = false;
            })
    }

    // Intercept clicks on ajax links
    function setActiveLink(element){
        const links = document.querySelectorAll('.sidebar-menu-link');
        links.forEach(l=>l.classList.toggle('active', l===element));
    }

    document.body.addEventListener('click', event => {
        // capture clicks on ajax links

        const link = event.target.closest('a.ajax-link');
        if (link && link.href) {
            event.preventDefault();
            setActiveLink(link);
            loadPage(link.href);
        }
    });

    // Handle back/forward navigation
    window.addEventListener('popstate', () => {
        loadPage(location.href, false);
    });
});
