/**
 * Portfolio Interactive Architecture
 * Author: Sohan Jambhule
 * Features: Three.js Interactive 3D Hero, GSAP ScrollTrigger, Custom Micro-interactions
 */

"use strict";

// User accessibility check
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouchDevice = () => window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

/* ==========================================================================
   1. Interactive Custom Cursor (Desktop Only)
   ========================================================================== */
function initCustomCursor() {
  const cursorDot = document.querySelector(".cursor-dot");
  const cursorGlow = document.querySelector(".cursor-glow");

  if (!cursorDot || !cursorGlow || isTouchDevice() || prefersReducedMotion) {
    if (cursorDot) cursorDot.style.display = "none";
    if (cursorGlow) cursorGlow.style.display = "none";
    return;
  }

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let dotX = mouseX;
  let dotY = mouseY;
  let glowX = mouseX;
  let glowY = mouseY;
  let isVisible = false;

  window.addEventListener("pointermove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (!isVisible) {
      cursorDot.style.opacity = "1";
      cursorGlow.style.opacity = "1";
      isVisible = true;
    }
  });

  window.addEventListener("pointerleave", () => {
    cursorDot.style.opacity = "0";
    cursorGlow.style.opacity = "0";
    isVisible = false;
  });

  // Attach hover states for interactive elements
  const interactiveTargets = document.querySelectorAll("a, button, input, textarea, .tech-tag, .project-card");
  interactiveTargets.forEach((el) => {
    el.addEventListener("pointerenter", () => document.body.classList.add("cursor-hover"));
    el.addEventListener("pointerleave", () => document.body.classList.remove("cursor-hover"));
  });

  // Smooth lerp loop for cursor follower
  function renderCursor() {
    // Dot moves tightly
    dotX += (mouseX - dotX) * 0.45;
    dotY += (mouseY - dotY) * 0.45;
    cursorDot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;

    // Glow follows with smooth lag
    glowX += (mouseX - glowX) * 0.18;
    glowY += (mouseY - glowY) * 0.18;
    cursorGlow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0) translate(-50%, -50%)`;

    requestAnimationFrame(renderCursor);
  }

  requestAnimationFrame(renderCursor);
}

/* ==========================================================================
   2. Three.js Interactive 3D Hero Focal Piece
   ========================================================================== */
function initHero3D() {
  const canvas = document.querySelector("#hero-canvas");
  const wrapper = document.querySelector(".canvas-wrapper");
  const heroSection = document.querySelector(".hero");

  if (!canvas || !wrapper || !window.THREE) return;

  const isMobile = window.innerWidth <= 680;

  // Scene setup
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 4.8);

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: !isMobile,
    powerPreference: "high-performance"
  });

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.25 : 1.75));

  // Focal Group
  const focalGroup = new THREE.Group();
  scene.add(focalGroup);

  // 1. Core Geometric Form (Refined Icosahedron with custom shaders/material)
  const detailLevel = isMobile ? 1 : 2;
  const coreGeometry = new THREE.IcosahedronGeometry(1.22, detailLevel);

  // Smooth metallic / iridescent core material
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: 0x14202d,
    roughness: 0.28,
    metalness: 0.85,
    emissive: 0x0f766e,
    emissiveIntensity: 0.35,
    flatShading: true
  });
  const coreMesh = new THREE.Mesh(coreGeometry, coreMaterial);
  focalGroup.add(coreMesh);

  // 2. Geometric Wireframe Lattice
  const wireGeometry = new THREE.IcosahedronGeometry(1.23, detailLevel);
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    wireframe: true,
    transparent: true,
    opacity: 0.4
  });
  const wireMesh = new THREE.Mesh(wireGeometry, wireMaterial);
  focalGroup.add(wireMesh);

  // 3. Subtle Outer Ring / Celestial Orbit
  const ringGeometry = new THREE.TorusGeometry(1.85, 0.012, 16, 80);
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.25
  });
  const ringMesh = new THREE.Mesh(ringGeometry, ringMaterial);
  ringMesh.rotation.x = Math.PI / 3;
  focalGroup.add(ringMesh);

  // 4. Ambient Constellation Particles
  const particleCount = isMobile ? 45 : 110;
  const particleCoords = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const dist = 1.6 + Math.random() * 1.5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);

    particleCoords[i * 3] = dist * Math.sin(phi) * Math.cos(theta);
    particleCoords[i * 3 + 1] = dist * Math.sin(phi) * Math.sin(theta);
    particleCoords[i * 3 + 2] = dist * Math.cos(phi);
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute("position", new THREE.BufferAttribute(particleCoords, 3));

  const particleMaterial = new THREE.PointsMaterial({
    color: 0x2dd4bf,
    size: isMobile ? 0.03 : 0.042,
    transparent: true,
    opacity: 0.75
  });

  const particleSystem = new THREE.Points(particleGeometry, particleMaterial);
  focalGroup.add(particleSystem);

  // Lighting
  const keyLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
  keyLight.position.set(4, 5, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0x2dd4bf, 1.8);
  fillLight.position.set(-4, -3, 3);
  scene.add(fillLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
  scene.add(ambientLight);

  // Responsive Canvas Sizing
  function resizeCanvas() {
    const width = wrapper.clientWidth || 360;
    const height = wrapper.clientHeight || 360;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  // Mouse Interaction (Subtle Parallax / Tilt)
  let targetRotX = 0;
  let targetRotY = 0;
  let mouseActive = false;

  window.addEventListener("pointermove", (e) => {
    if (prefersReducedMotion) return;
    const normX = (e.clientX / window.innerWidth) * 2 - 1;
    const normY = -(e.clientY / window.innerHeight) * 2 + 1;
    targetRotY = normX * 0.45;
    targetRotX = -normY * 0.35;
    mouseActive = true;
  });

  // Render loop with automatic visibility pause to save battery
  let isSectionVisible = true;
  if ("IntersectionObserver" in window && heroSection) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        isSectionVisible = entry.isIntersecting;
      });
    }, { threshold: 0.05 });
    observer.observe(heroSection);
  }

  let clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    if (!isSectionVisible) return;

    const delta = clock.getDelta();
    const elapsedTime = clock.getElapsedTime();

    if (!prefersReducedMotion) {
      // Natural idle drift
      coreMesh.rotation.y += 0.28 * delta;
      coreMesh.rotation.x += 0.12 * delta;

      wireMesh.rotation.y = coreMesh.rotation.y;
      wireMesh.rotation.x = coreMesh.rotation.x;

      ringMesh.rotation.z += 0.15 * delta;
      ringMesh.rotation.x = Math.PI / 3 + Math.sin(elapsedTime * 0.5) * 0.08;

      particleSystem.rotation.y -= 0.08 * delta;
      particleSystem.rotation.x += 0.04 * delta;

      // Mouse interactive tilt with smooth damping (lerp)
      if (mouseActive) {
        focalGroup.rotation.y += (targetRotY - focalGroup.rotation.y) * 0.06;
        focalGroup.rotation.x += (targetRotX - focalGroup.rotation.x) * 0.06;
      }
    }

    renderer.render(scene, camera);
  }

  animate();
}

/* ==========================================================================
   3. GSAP ScrollTrigger Animations (Progressive Enhancement)
   ========================================================================== */
function initScrollAnimations() {
  // If user prefers reduced motion or GSAP didn't load, keep natural CSS visibility
  if (prefersReducedMotion || !window.gsap) return;

  if (window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
  }

  // 1. Navigation Header Reveal
  gsap.from(".site-header", {
    y: -30,
    opacity: 0,
    duration: 0.9,
    ease: "power3.out"
  });

  // 2. Hero Section Staggered Entrance
  gsap.from(".hero-content .reveal", {
    y: 32,
    opacity: 0,
    duration: 0.9,
    stagger: 0.12,
    ease: "power3.out",
    clearProps: "all"
  });

  gsap.from(".hero-visual", {
    scale: 0.9,
    opacity: 0,
    duration: 1.1,
    ease: "power2.out",
    delay: 0.2,
    clearProps: "all"
  });

  // 3. Section Reveal Triggering
  const sections = ["#about", "#experience", "#projects", "#contact"];

  sections.forEach((secId) => {
    const section = document.querySelector(secId);
    if (!section) return;

    const headings = section.querySelectorAll(".section-heading");
    const cards = section.querySelectorAll(".project-card, .bio-panel, .skills-panel, .timeline-item, .contact-form, .contact-card");

    if (headings.length) {
      gsap.from(headings, {
        scrollTrigger: {
          trigger: section,
          start: "top 82%",
          once: true
        },
        y: 28,
        opacity: 0,
        duration: 0.8,
        ease: "power3.out",
        clearProps: "all"
      });
    }

    if (cards.length) {
      gsap.from(cards, {
        scrollTrigger: {
          trigger: section,
          start: "top 78%",
          once: true
        },
        y: 35,
        opacity: 0,
        duration: 0.85,
        stagger: 0.14,
        ease: "power3.out",
        clearProps: "all"
      });
    }
  });

  // Active navigation tracking
  const navItems = document.querySelectorAll(".nav-item");
  const observedSections = document.querySelectorAll("section[id]");

  window.addEventListener("scroll", () => {
    let currentId = "";
    const scrollPos = window.scrollY + 200;

    observedSections.forEach((section) => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      if (scrollPos >= top && scrollPos < top + height) {
        currentId = section.getAttribute("id");
      }
    });

    navItems.forEach((link) => {
      link.classList.remove("active");
      if (link.getAttribute("href") === `#${currentId}`) {
        link.classList.add("active");
      }
    });
  }, { passive: true });
}

/* ==========================================================================
   4. UI Utilities & Interactive Handlers
   ========================================================================== */
function initUIHandlers() {
  // Sticky Navbar Glass Effect
  const navbar = document.querySelector(".site-header");
  if (navbar) {
    window.addEventListener("scroll", () => {
      if (window.scrollY > 40) {
        navbar.classList.add("scrolled");
      } else {
        navbar.classList.remove("scrolled");
      }
    }, { passive: true });
  }

  // Dynamic Current Year in Footer
  const yearElement = document.querySelector("#current-year");
  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // Copy Email to Clipboard with Toast Notification
  const copyBtn = document.querySelector(".copy-email-btn");
  const toast = document.querySelector("#toast");

  if (copyBtn && toast) {
    copyBtn.addEventListener("click", () => {
      const email = copyBtn.getAttribute("data-email") || "sohanjambhule25@gmail.com";
      
      navigator.clipboard.writeText(email).then(() => {
        toast.classList.add("active");
        setTimeout(() => toast.classList.remove("active"), 2800);
      }).catch(() => {
        // Fallback
        window.location.href = `mailto:${email}`;
      });
    });
  }

  // Contact Form Feedback Handler
  const contactForm = document.querySelector("#contact-form");
  const formStatus = document.querySelector("#form-status");

  if (contactForm && formStatus) {
    contactForm.addEventListener("submit", (e) => {
      const submitBtn = contactForm.querySelector("#submit-btn");
      if (submitBtn) {
        submitBtn.innerHTML = `<span>Opening Mail Client...</span>`;
      }
      formStatus.textContent = "Redirecting to your default email client...";
      // Let standard action="mailto:..." proceed smoothly
    });
  }
}

/* ==========================================================================
   Initialization on DOM Ready
   ========================================================================== */
document.addEventListener("DOMContentLoaded", () => {
  initCustomCursor();
  initHero3D();
  initScrollAnimations();
  initUIHandlers();
});
