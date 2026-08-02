// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

document.addEventListener('DOMContentLoaded', () => {

    // 1. Preloader Animation
    const preloader = document.querySelector('.preloader');
    const counter = document.querySelector('.loader-counter');
    
    let count = 0;
    const updateCounter = () => {
        if (count < 100) {
            count += Math.floor(Math.random() * 10) + 1;
            if (count > 100) count = 100;
            counter.textContent = count + '%';
            setTimeout(updateCounter, 50);
        } else {
            // Loading complete animation
            gsap.to('.loader-counter, .loader-text', {
                y: -50,
                opacity: 0,
                duration: 0.8,
                ease: "power3.inOut"
            });
            
            gsap.to(preloader, {
                yPercent: -100,
                duration: 1.2,
                ease: "expo.inOut",
                delay: 0.5,
                onComplete: () => {
                    document.body.classList.remove('loading');
                    initAnimations();
                }
            });
        }
    };
    updateCounter();

    // 2. Smooth Scrolling (Lenis)
    const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), 
        direction: 'vertical',
        gestureDirection: 'vertical',
        smooth: true,
        mouseMultiplier: 1,
        smoothTouch: false,
        touchMultiplier: 2,
        infinite: false,
    });

    function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);

    // Integrate Lenis with ScrollTrigger
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time)=>{
        lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0, 0);

    // 3. Custom Cursor Logic
    const cursorDot = document.querySelector('.cursor-dot');
    const cursorOutline = document.querySelector('.cursor-outline');
    let mouseX = 0, mouseY = 0;
    let outlineX = 0, outlineY = 0;

    window.addEventListener('mousemove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        
        // Dot follows instantly
        cursorDot.style.transform = `translate(${mouseX}px, ${mouseY}px)`;
    });

    // Outline follows with easing
    const renderCursor = () => {
        outlineX += (mouseX - outlineX) * 0.15;
        outlineY += (mouseY - outlineY) * 0.15;
        cursorOutline.style.transform = `translate(${outlineX}px, ${outlineY}px)`;
        requestAnimationFrame(renderCursor);
    };
    requestAnimationFrame(renderCursor);

    // Hover states for cursor
    const hoverTargets = document.querySelectorAll('.hover-target');
    hoverTargets.forEach(target => {
        target.addEventListener('mouseenter', () => {
            const text = target.getAttribute('data-cursor');
            if(text) {
                cursorOutline.setAttribute('data-text', text);
                cursorOutline.classList.add('hover-text');
            } else {
                cursorOutline.classList.add('hover');
            }
        });
        target.addEventListener('mouseleave', () => {
            cursorOutline.classList.remove('hover');
            cursorOutline.classList.remove('hover-text');
            cursorOutline.removeAttribute('data-text');
        });
    });


    // 4. GSAP Animations (initialized after preloader)
    function initAnimations() {
        
        // Hero Text Entry
        gsap.to('.line-inner', {
            y: 0,
            duration: 1.5,
            ease: "power4.out",
            stagger: 0.1
        });

        // About Text Reveal (Split text effect manually via opacity here for simplicity)
        gsap.from('.reveal-text', {
            scrollTrigger: {
                trigger: '.about',
                start: 'top 80%',
            },
            y: 50,
            opacity: 0,
            duration: 1.2,
            ease: "power3.out"
        });

        // Horizontal Scroll for Projects
        const projectsContainer = document.querySelector('.projects-slider');
        
        // Only init horizontal scroll on desktop
        if(window.innerWidth > 768) {
            let scrollTween = gsap.to(projectsContainer, {
                x: () => -(projectsContainer.scrollWidth - window.innerWidth),
                ease: "none",
                scrollTrigger: {
                    trigger: ".projects",
                    pin: true,
                    scrub: 1,
                    end: () => "+=" + projectsContainer.scrollWidth
                }
            });
        }

        // Experience Rows Reveal
        const expRows = document.querySelectorAll('.reveal-row');
        expRows.forEach((row, i) => {
            gsap.from(row, {
                scrollTrigger: {
                    trigger: row,
                    start: 'top 90%'
                },
                x: -30,
                opacity: 0,
                duration: 0.8,
                delay: i * 0.1,
                ease: "power2.out"
            });
        });

        // Data Columns Reveal
        const dataCols = document.querySelectorAll('.reveal-col');
        dataCols.forEach((col, i) => {
            gsap.from(col, {
                scrollTrigger: {
                    trigger: '.data-grid',
                    start: 'top 80%'
                },
                y: 50,
                opacity: 0,
                duration: 1,
                delay: i * 0.2,
                ease: "power3.out"
            });
        });
    }

});
