// Generic AJAX navigation handler for links with the class "ajax-link".
// Ensures smooth content replacement, loader overlay and history support.

document.addEventListener('DOMContentLoaded', () => {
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

    function loadPage(url, pushState = true) {
        showLoader();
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
                // Inject external stylesheets
                doc.querySelectorAll('link[rel="stylesheet"]').forEach(styleLink => {
                    const href = styleLink.getAttribute('href');
                    if (href && !document.querySelector(`link[rel="stylesheet"][href="${href}"]`)) {
                        const clone = styleLink.cloneNode(true);
                        document.head.appendChild(clone);
                    }
                });

                // Inject inline <style> blocks (page-specific CSS)
                doc.querySelectorAll('style').forEach(styleTag => {
                    const css = styleTag.textContent.trim();
                    if (!css) return;
                    const exists = Array.from(document.head.querySelectorAll('style')).some(s => s.textContent.trim() === css);
                    if (!exists) {
                        const clone = styleTag.cloneNode(true);
                        document.head.appendChild(clone);
                    }
                });

                const newMain = doc.querySelector('main.main-content');
                if (newMain) {
                    mainContent.innerHTML = newMain.innerHTML;
                }
                // Inject external scripts once
                doc.querySelectorAll('script[src]').forEach(ext => {
                    const src = ext.getAttribute('src');
                    if (src && !document.querySelector(`script[src="${src}"]`)) {
                        const s = document.createElement('script');
                        s.src = src;
                        document.body.appendChild(s);
                    }
                });

                // Execute inline scripts immediately (mainly for small page-specific init)
                doc.querySelectorAll('script:not([src])').forEach(inline => {
                    if (inline.textContent) {
                        try { new Function(inline.textContent)(); } catch(e){ console.error('Inline script error', e); }
                    }
                });

                document.title = doc.title;
                if (pushState) {
                    history.pushState({}, '', url);
                }
                fadeIn();
                updateActiveSidebar(new URL(url, location.origin).pathname);
            })
            .catch(err => console.error('Navigation error:', err))
            .finally(hideLoader);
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
