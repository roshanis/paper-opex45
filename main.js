/**
 * CardioML - Interactive Paper Visualization
 * Three.js powered visualization for MI research paper
 */

// ============================================
// INITIALIZATION
// ============================================

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
    initThreeJS();
    initScrollAnimations();
    initNeuralNetworkCanvas();
    initNavigation();
    initIntersectionObserver();
});

// ============================================
// THREE.JS SCENE
// ============================================

let scene, camera, renderer;
let heartMesh, particles, bloodCells;
let mouseX = 0, mouseY = 0;
let targetMouseX = 0, targetMouseY = 0;
let clock;

function initThreeJS() {
    const container = document.getElementById('canvas-container');
    
    // Scene setup
    scene = new THREE.Scene();
    clock = new THREE.Clock();
    
    // Camera
    camera = new THREE.PerspectiveCamera(
        60,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );
    camera.position.z = 30;
    
    // Renderer
    renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);
    
    // Create scene elements
    createHeart();
    createParticleSystem();
    createBloodCells();
    createAmbientParticles();
    
    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    
    const pointLight1 = new THREE.PointLight(0x0d9488, 2, 100);
    pointLight1.position.set(10, 10, 20);
    scene.add(pointLight1);
    
    const pointLight2 = new THREE.PointLight(0xf97066, 1.5, 100);
    pointLight2.position.set(-10, -10, 20);
    scene.add(pointLight2);
    
    // Event listeners
    window.addEventListener('resize', onWindowResize);
    document.addEventListener('mousemove', onMouseMove);
    
    // Start animation loop
    animate();
}

function createHeart() {
    // Create a stylized heart shape using custom geometry
    const heartShape = new THREE.Shape();
    
    // Heart shape path
    const x = 0, y = 0;
    heartShape.moveTo(x, y + 2.5);
    heartShape.bezierCurveTo(x, y + 2.5, x - 2.5, y, x - 2.5, y);
    heartShape.bezierCurveTo(x - 5.5, y, x - 5.5, y + 3.5, x - 5.5, y + 3.5);
    heartShape.bezierCurveTo(x - 5.5, y + 5.5, x - 3.5, y + 7.7, x, y + 9.5);
    heartShape.bezierCurveTo(x + 3.5, y + 7.7, x + 5.5, y + 5.5, x + 5.5, y + 3.5);
    heartShape.bezierCurveTo(x + 5.5, y + 3.5, x + 5.5, y, x + 2.5, y);
    heartShape.bezierCurveTo(x + 2.5, y, x, y + 2.5, x, y + 2.5);
    
    const extrudeSettings = {
        depth: 2,
        bevelEnabled: true,
        bevelSegments: 8,
        steps: 2,
        bevelSize: 0.8,
        bevelThickness: 0.8
    };
    
    const geometry = new THREE.ExtrudeGeometry(heartShape, extrudeSettings);
    geometry.center();
    geometry.rotateX(Math.PI);
    
    // Custom shader material for the heart
    const heartMaterial = new THREE.ShaderMaterial({
        uniforms: {
            time: { value: 0 },
            color1: { value: new THREE.Color(0xf97066) },
            color2: { value: new THREE.Color(0xfda4af) }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vPosition;
            uniform float time;
            
            void main() {
                vNormal = normal;
                vPosition = position;
                
                // Heartbeat effect
                float beat = sin(time * 4.0) * 0.5 + 0.5;
                beat = pow(beat, 4.0);
                float scale = 1.0 + beat * 0.08;
                
                vec3 pos = position * scale;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
            }
        `,
        fragmentShader: `
            uniform vec3 color1;
            uniform vec3 color2;
            uniform float time;
            varying vec3 vNormal;
            varying vec3 vPosition;
            
            void main() {
                vec3 light = normalize(vec3(0.5, 0.5, 1.0));
                float intensity = dot(vNormal, light) * 0.5 + 0.5;
                
                // Gradient based on position
                float gradient = (vPosition.y + 5.0) / 10.0;
                vec3 color = mix(color1, color2, gradient);
                
                // Add some glow
                float glow = pow(1.0 - abs(dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
                color += glow * 0.3;
                
                // Final color with lighting
                color *= intensity * 0.8 + 0.4;
                
                gl_FragColor = vec4(color, 0.95);
            }
        `,
        transparent: true
    });
    
    heartMesh = new THREE.Mesh(geometry, heartMaterial);
    heartMesh.scale.set(0.8, 0.8, 0.8);
    heartMesh.position.set(12, 0, 0);
    scene.add(heartMesh);
}

function createParticleSystem() {
    const particleCount = 500;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    
    const tealColor = new THREE.Color(0x0d9488);
    const coralColor = new THREE.Color(0xf97066);
    
    for (let i = 0; i < particleCount; i++) {
        // Spread particles in a sphere around the scene
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const r = 15 + Math.random() * 25;
        
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi) - 10;
        
        // Random color between teal and coral
        const mixRatio = Math.random();
        const color = tealColor.clone().lerp(coralColor, mixRatio);
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
        
        sizes[i] = Math.random() * 0.5 + 0.1;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
        size: 0.3,
        vertexColors: true,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true
    });
    
    particles = new THREE.Points(geometry, material);
    scene.add(particles);
}

function createBloodCells() {
    // Create red blood cell-like particles flowing
    const cellCount = 50;
    const cells = new THREE.Group();
    
    for (let i = 0; i < cellCount; i++) {
        const geometry = new THREE.TorusGeometry(0.3, 0.15, 8, 16);
        const material = new THREE.MeshPhongMaterial({
            color: 0xf97066,
            transparent: true,
            opacity: 0.7,
            shininess: 100
        });
        
        const cell = new THREE.Mesh(geometry, material);
        
        // Random position in a cylindrical flow path
        const angle = Math.random() * Math.PI * 2;
        const radius = 3 + Math.random() * 8;
        cell.position.x = Math.cos(angle) * radius + 12;
        cell.position.y = (Math.random() - 0.5) * 20;
        cell.position.z = Math.sin(angle) * radius - 5;
        
        cell.rotation.x = Math.random() * Math.PI;
        cell.rotation.y = Math.random() * Math.PI;
        
        cell.userData = {
            angle: angle,
            radius: radius,
            speed: 0.2 + Math.random() * 0.3,
            yOffset: cell.position.y,
            ySpeed: 0.5 + Math.random() * 0.5
        };
        
        cells.add(cell);
    }
    
    bloodCells = cells;
    scene.add(bloodCells);
}

function createAmbientParticles() {
    // DNA helix-like spiral particles
    const spiralParticles = new THREE.Group();
    const particleCount = 200;
    
    for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount) * Math.PI * 8;
        const x = Math.cos(t) * 3 - 15;
        const y = (i / particleCount - 0.5) * 30;
        const z = Math.sin(t) * 3 - 10;
        
        const geometry = new THREE.SphereGeometry(0.05, 8, 8);
        const material = new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0x0d9488 : 0xfbbf24,
            transparent: true,
            opacity: 0.2
        });
        
        const particle = new THREE.Mesh(geometry, material);
        particle.position.set(x, y, z);
        particle.userData = { originalY: y, index: i };
        spiralParticles.add(particle);
    }
    
    scene.add(spiralParticles);
    
    // Store reference for animation
    window.spiralParticles = spiralParticles;
}

function onWindowResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function onMouseMove(event) {
    targetMouseX = (event.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = -(event.clientY / window.innerHeight) * 2 + 1;
}

function animate() {
    requestAnimationFrame(animate);
    
    const time = clock.getElapsedTime();
    
    // Smooth mouse following
    mouseX += (targetMouseX - mouseX) * 0.05;
    mouseY += (targetMouseY - mouseY) * 0.05;
    
    // Update heart (slowed down)
    if (heartMesh) {
        heartMesh.material.uniforms.time.value = time * 0.5;
        heartMesh.rotation.y = Math.sin(time * 0.2) * 0.05 + mouseX * 0.1;
        heartMesh.rotation.x = Math.cos(time * 0.15) * 0.025 + mouseY * 0.05;
    }
    
    // Rotate particles (slowed down)
    if (particles) {
        particles.rotation.y = time * 0.015;
        particles.rotation.x = Math.sin(time * 0.05) * 0.05;
    }
    
    // Animate blood cells (slowed down)
    if (bloodCells) {
        bloodCells.children.forEach((cell, index) => {
            const data = cell.userData;
            data.angle += data.speed * 0.003;
            
            cell.position.x = Math.cos(data.angle) * data.radius + 12;
            cell.position.z = Math.sin(data.angle) * data.radius - 5;
            cell.position.y = data.yOffset + Math.sin(time * data.ySpeed * 0.3 + index) * 1;
            
            cell.rotation.x += 0.003;
            cell.rotation.z += 0.004;
        });
    }
    
    // Animate spiral particles (subtle)
    if (window.spiralParticles) {
        window.spiralParticles.rotation.y = time * 0.02;
        window.spiralParticles.children.forEach((particle) => {
            const offset = Math.sin(time * 0.5 + particle.userData.index * 0.1) * 0.1;
            particle.position.y = particle.userData.originalY + offset;
        });
    }
    
    // Camera subtle movement
    camera.position.x = mouseX * 2;
    camera.position.y = mouseY * 1;
    camera.lookAt(scene.position);
    
    renderer.render(scene, camera);
}

// ============================================
// SCROLL ANIMATIONS
// ============================================

function initScrollAnimations() {
    gsap.registerPlugin(ScrollTrigger);
    
    // Progress bar
    gsap.to('.progress-bar', {
        width: '100%',
        ease: 'none',
        scrollTrigger: {
            trigger: 'body',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.3
        }
    });
    
    // Heart position based on scroll
    if (heartMesh) {
        ScrollTrigger.create({
            trigger: '.content-wrapper',
            start: 'top top',
            end: 'bottom bottom',
            scrub: 1,
            onUpdate: (self) => {
                const progress = self.progress;
                
                // Move heart across sections
                if (heartMesh) {
                    heartMesh.position.x = 12 - progress * 24;
                    heartMesh.position.y = Math.sin(progress * Math.PI) * 5;
                    heartMesh.scale.setScalar(0.8 - progress * 0.3);
                }
            }
        });
    }
    
    // Section-specific animations
    gsap.utils.toArray('.section').forEach((section, index) => {
        ScrollTrigger.create({
            trigger: section,
            start: 'top center',
            end: 'bottom center',
            onEnter: () => updateActiveSection(index),
            onEnterBack: () => updateActiveSection(index)
        });
    });
}

function updateActiveSection(index) {
    document.querySelectorAll('.nav-link').forEach((link, i) => {
        link.classList.toggle('active', i === index);
    });
}

// ============================================
// NEURAL NETWORK CANVAS
// ============================================

function initNeuralNetworkCanvas() {
    const canvas = document.getElementById('nn-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    
    // Set canvas size
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    // Neural network structure
    const layers = [4, 6, 8, 6, 3];
    const nodes = [];
    const connections = [];
    
    // Calculate node positions
    const layerSpacing = rect.width / (layers.length + 1);
    
    layers.forEach((nodeCount, layerIndex) => {
        const layerNodes = [];
        const nodeSpacing = rect.height / (nodeCount + 1);
        
        for (let i = 0; i < nodeCount; i++) {
            layerNodes.push({
                x: layerSpacing * (layerIndex + 1),
                y: nodeSpacing * (i + 1),
                activation: Math.random()
            });
        }
        nodes.push(layerNodes);
    });
    
    // Create connections
    for (let i = 0; i < nodes.length - 1; i++) {
        nodes[i].forEach((node1) => {
            nodes[i + 1].forEach((node2) => {
                connections.push({
                    from: node1,
                    to: node2,
                    weight: Math.random()
                });
            });
        });
    }
    
    // Animation
    let animationTime = 0;
    
    function drawNetwork() {
        ctx.clearRect(0, 0, rect.width, rect.height);
        animationTime += 0.008;
        
        // Draw connections
        connections.forEach((conn) => {
            const pulse = Math.sin(animationTime * 1.5 + conn.weight * 10) * 0.5 + 0.5;
            const alpha = 0.1 + pulse * 0.2 * conn.weight;
            
            ctx.beginPath();
            ctx.strokeStyle = `rgba(13, 148, 136, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.moveTo(conn.from.x, conn.from.y);
            ctx.lineTo(conn.to.x, conn.to.y);
            ctx.stroke();
            
            // Data flow particle
            if (Math.random() > 0.98) {
                const t = (animationTime * conn.weight) % 1;
                const px = conn.from.x + (conn.to.x - conn.from.x) * t;
                const py = conn.from.y + (conn.to.y - conn.from.y) * t;
                
                ctx.beginPath();
                ctx.fillStyle = `rgba(249, 112, 102, ${0.8})`;
                ctx.arc(px, py, 2, 0, Math.PI * 2);
                ctx.fill();
            }
        });
        
        // Draw nodes
        nodes.forEach((layer, layerIndex) => {
            layer.forEach((node) => {
                const pulse = Math.sin(animationTime * 0.8 + node.activation * 5) * 0.2 + 0.8;
                
                // Glow
                const gradient = ctx.createRadialGradient(
                    node.x, node.y, 0,
                    node.x, node.y, 15
                );
                gradient.addColorStop(0, `rgba(13, 148, 136, ${0.3 * pulse})`);
                gradient.addColorStop(1, 'rgba(13, 148, 136, 0)');
                
                ctx.beginPath();
                ctx.fillStyle = gradient;
                ctx.arc(node.x, node.y, 15, 0, Math.PI * 2);
                ctx.fill();
                
                // Node
                ctx.beginPath();
                const nodeGradient = ctx.createRadialGradient(
                    node.x, node.y, 0,
                    node.x, node.y, 6
                );
                nodeGradient.addColorStop(0, `rgba(255, 255, 255, ${0.9 * pulse})`);
                nodeGradient.addColorStop(1, `rgba(13, 148, 136, ${0.7 * pulse})`);
                ctx.fillStyle = nodeGradient;
                ctx.arc(node.x, node.y, 6, 0, Math.PI * 2);
                ctx.fill();
            });
        });
        
        requestAnimationFrame(drawNetwork);
    }
    
    drawNetwork();
}

// ============================================
// NAVIGATION
// ============================================

function initNavigation() {
    // Smooth scroll for nav links
    document.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetId = link.getAttribute('href');
            const target = document.querySelector(targetId);
            
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// ============================================
// INTERSECTION OBSERVER FOR REVEALS
// ============================================

function initIntersectionObserver() {
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.2
    };
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, observerOptions);
    
    // Observe all section contents
    document.querySelectorAll('.section-content').forEach((section) => {
        observer.observe(section);
    });
    
    // Observe accuracy rings for animation trigger
    const ringObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, { threshold: 0.5 });
    
    document.querySelectorAll('.accuracy-ring').forEach((ring) => {
        ringObserver.observe(ring);
    });
}

// ============================================
// RISK FACTOR INTERACTIONS
// ============================================

document.querySelectorAll('.risk-factor').forEach((factor) => {
    factor.addEventListener('mouseenter', () => {
        // Pause orbit animation on hover
        factor.style.animationPlayState = 'paused';
    });
    
    factor.addEventListener('mouseleave', () => {
        factor.style.animationPlayState = 'running';
    });
});

// ============================================
// PARALLAX EFFECTS
// ============================================

let ticking = false;

window.addEventListener('scroll', () => {
    if (!ticking) {
        window.requestAnimationFrame(() => {
            const scrollY = window.scrollY;
            
            // Parallax for hero section
            const heroSection = document.querySelector('.hero-section');
            if (heroSection) {
                const heroContent = heroSection.querySelector('.section-content');
                if (heroContent) {
                    heroContent.style.transform = `translateY(${scrollY * 0.3}px)`;
                    heroContent.style.opacity = 1 - scrollY / 800;
                }
            }
            
            ticking = false;
        });
        
        ticking = true;
    }
});

// ============================================
// PRELOADER (Optional Enhancement)
// ============================================

window.addEventListener('load', () => {
    document.body.classList.add('loaded');
    
    // Initial reveal animation
    gsap.from('.hero-badge', {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 0.3,
        ease: 'power3.out'
    });
    
    gsap.from('.title-line', {
        opacity: 0,
        y: 50,
        duration: 1,
        stagger: 0.15,
        delay: 0.5,
        ease: 'power3.out'
    });
    
    gsap.from('.hero-subtitle', {
        opacity: 0,
        y: 30,
        duration: 1,
        delay: 1,
        ease: 'power3.out'
    });
    
    gsap.from('.stat', {
        opacity: 0,
        y: 30,
        duration: 0.8,
        stagger: 0.1,
        delay: 1.2,
        ease: 'power3.out'
    });
    
    gsap.from('.scroll-indicator', {
        opacity: 0,
        duration: 1,
        delay: 1.8,
        ease: 'power3.out'
    });
});

console.log('CardioML visualization initialized ✨');

