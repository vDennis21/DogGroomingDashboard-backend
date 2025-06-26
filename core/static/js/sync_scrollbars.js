/**
 * Enhanced table scrolling with sticky horizontal scrollbar, sticky header, and edge-detection auto-scrolling
 * With fixes for Actions column header and scrollbar positioning
 */
document.addEventListener('DOMContentLoaded', function() {
    const tableScrollContainer = document.getElementById('tableScrollContainer');
    const topScrollbar = document.getElementById('topScrollbar');
    const scrollPlaceholder = document.getElementById('scrollPlaceholder');
    
    // Only proceed if all elements exist
    if (!tableScrollContainer || !topScrollbar || !scrollPlaceholder) return;
    
    // Fix the Actions column header
    const fixActionsHeader = function() {
        const actionsHeader = document.querySelector('.prices-table th:last-child');
        if (actionsHeader) {
            actionsHeader.style.position = 'sticky';
            actionsHeader.style.right = '0';
            actionsHeader.style.top = '0';
            actionsHeader.style.zIndex = '9999';
            actionsHeader.style.backgroundColor = '#f8f9fa';
            actionsHeader.style.borderLeft = '1px solid #dee2e6';
        }
    };
    
    // Position the horizontal scrollbar correctly
    const positionScrollbar = function() {
        const scrollbarContainer = topScrollbar.parentElement;
        if (scrollbarContainer) {
            scrollbarContainer.style.marginTop = '10px';
            scrollbarContainer.style.marginBottom = '5px';
            scrollbarContainer.style.position = 'relative';
            scrollbarContainer.style.zIndex = '10';
        }
    };
    
    // Function to update the width of the scroll placeholder to match the table width
    function updateScrollPlaceholderWidth() {
        const table = tableScrollContainer.querySelector('.prices-table');
        if (table) {
            // Set the placeholder width to match the table width
            const tableWidth = table.offsetWidth;
            scrollPlaceholder.style.width = tableWidth + 'px';
            
            // Adjust the sticky scrollbar wrapper width to match the container
            const stickyWrapper = topScrollbar.parentElement;
            if (stickyWrapper) {
                stickyWrapper.style.width = tableScrollContainer.clientWidth + 'px';
            }
            
            // Show/hide the scrollbar based on whether it's needed
            if (tableWidth > tableScrollContainer.clientWidth) {
                topScrollbar.style.display = 'block';
                stickyWrapper.style.display = 'block';
            } else {
                topScrollbar.style.display = 'none';
                stickyWrapper.style.display = 'none';
            }
        }
    }
    
    // Set a fixed height for the table container to enable vertical scrolling
    function adjustTableHeight() {
        const viewportHeight = window.innerHeight;
        const tableTop = tableScrollContainer.getBoundingClientRect().top;
        const idealHeight = viewportHeight - tableTop - 20; // 20px buffer
        tableScrollContainer.style.height = Math.max(400, idealHeight) + 'px';
    }
    
    // Initial setup
    updateScrollPlaceholderWidth();
    adjustTableHeight();
    fixActionsHeader();
    positionScrollbar();
    
    // When top scrollbar is scrolled, sync the table container
    topScrollbar.addEventListener('scroll', function() {
        tableScrollContainer.scrollLeft = this.scrollLeft;
    });
    
    // When table container is scrolled, sync the top scrollbar
    tableScrollContainer.addEventListener('scroll', function() {
        topScrollbar.scrollLeft = this.scrollLeft;
    });
    
    // Adjust height on window resize
    window.addEventListener('resize', function() {
        adjustTableHeight();
        updateScrollPlaceholderWidth();
    });
    
    // Set up a MutationObserver to detect changes to the table (e.g., columns being shown/hidden)
    const observer = new MutationObserver(function(mutations) {
        updateScrollPlaceholderWidth();
    });
    
    // Start observing the table for attribute changes (like style changes that show/hide columns)
    const table = tableScrollContainer.querySelector('.prices-table');
    if (table) {
        observer.observe(table, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    }
    
    // Add hover effect to indicate scrollability
    topScrollbar.addEventListener('mouseenter', function() {
        if (this.scrollWidth > this.clientWidth) {
            this.style.cursor = 'grab';
        }
    });
    
    // Add hover effect to table container
    tableScrollContainer.addEventListener('mouseleave', function() {
        this.style.cursor = 'default';
    });
    
    // Automatic edge-scrolling functionality when mouse is near the edges
    tableScrollContainer.addEventListener('mousemove', function(e) {
        // Only activate if scrolling is needed
        if (this.scrollWidth <= this.clientWidth) return;
        
        // Only activate near the edges of the container
        const edgeSize = 50; // pixels from edge to activate scrolling
        const containerRect = this.getBoundingClientRect();
        const containerWidth = containerRect.width;
        const mouseX = e.clientX - containerRect.left;
        
        // Check if mouse is near the left or right edge
        if (mouseX < edgeSize) {
            // Near left edge, scroll left
            const scrollSpeed = 3 * (1 - mouseX / edgeSize); // Slower speed for smoother scrolling
            this.scrollLeft -= scrollSpeed;
            topScrollbar.scrollLeft = this.scrollLeft; // Keep scrollbars in sync
        } else if (mouseX > containerWidth - edgeSize) {
            // Near right edge, scroll right
            const scrollSpeed = 3 * (1 - (containerWidth - mouseX) / edgeSize);
            this.scrollLeft += scrollSpeed;
            topScrollbar.scrollLeft = this.scrollLeft; // Keep scrollbars in sync
        }
    });
});
