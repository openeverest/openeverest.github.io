(function () {
  'use strict';

  const PARTICLE_COUNT = 1000;
  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function safeUrl(value) {
    try {
      const url = new URL(value, window.location.origin);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch (error) {
      return '';
    }
  }

  function sampleTargets() {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 360;
    const context = canvas.getContext('2d');
    if (!context) return [];

    context.fillStyle = '#fff';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = '900 285px ui-sans-serif, system-ui, sans-serif';
    context.fillText('1000', canvas.width / 2, canvas.height / 2 + 12);

    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const points = [];
    for (let y = 7; y < canvas.height; y += 5) {
      for (let x = 7; x < canvas.width; x += 5) {
        if (pixels[(y * canvas.width + x) * 4 + 3] > 120) {
          points.push({ x: x / canvas.width, y: y / canvas.height });
        }
      }
    }

    for (let index = points.length - 1; index > 0; index -= 1) {
      const target = Math.floor(Math.random() * (index + 1));
      [points[index], points[target]] = [points[target], points[index]];
    }

    return Array.from(
      { length: PARTICLE_COUNT },
      (_, index) => points[index % points.length] || { x: 0.5, y: 0.5 }
    );
  }

  function init(root) {
    if (root.dataset.ready === 'true') return;
    root.dataset.ready = 'true';

    const canvas = root.querySelector('[data-star-canvas]');
    const avatar = root.querySelector('[data-star-avatar]');
    const label = root.querySelector('[data-star-label]');
    const title = root.querySelector('[data-star-detail-title]');
    const text = root.querySelector('[data-star-detail-text]');
    const link = root.querySelector('[data-star-detail-link]');
    const hint = root.querySelector('[data-star-hint]');
    if (!canvas || !canvas.getContext) return;

    const context = canvas.getContext('2d');
    const targets = sampleTargets();
    let width = 0;
    let height = 0;
    let particles = [];
    let stargazers = [];
    let selectedIndex = -1;
    let selectionLocked = false;
    let frame = 0;
    let visible = true;
    let startedAt = performance.now();
    let pointer = { x: -1000, y: -1000, active: false };

    function makeParticle(index) {
      const startX = Math.random() * width;
      const startY = Math.random() * height;
      return {
        index,
        x: startX,
        y: startY,
        startX,
        startY,
        target: targets[index],
        size: 0.9 + Math.random() * 1.2,
        alpha: 0.38 + Math.random() * 0.58,
        phase: Math.random() * TAU,
        speed: 0.45 + Math.random() * 0.8,
      };
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!particles.length) {
        particles = Array.from({ length: PARTICLE_COUNT }, (_, index) => makeParticle(index));
      }
      if (reducedMotion) draw(performance.now());
    }

    function drawStar(x, y, radius, fill) {
      context.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const distance = point % 2 === 0 ? radius : radius * 0.42;
        const px = x + Math.cos(angle) * distance;
        const py = y + Math.sin(angle) * distance;
        if (point === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    }

    function draw(now) {
      context.clearRect(0, 0, width, height);
      const progress = reducedMotion
        ? 1
        : Math.min(1, Math.max(0, (now - startedAt - 180) / 2400));
      const eased = 1 - Math.pow(1 - progress, 3);
      const time = now / 1000;

      particles.forEach((particle) => {
        const targetX = particle.target.x * width;
        const targetY = particle.target.y * height;
        if (reducedMotion) {
          particle.x = targetX;
          particle.y = targetY;
        } else if (progress < 1) {
          const floatX = Math.sin(time * particle.speed + particle.phase) * (1 - eased) * 10;
          const floatY = Math.cos(time * particle.speed * 0.8 + particle.phase) * (1 - eased) * 10;
          particle.x = particle.startX + (targetX - particle.startX) * eased + floatX;
          particle.y = particle.startY + (targetY - particle.startY) * eased + floatY;
        } else {
          const driftX = Math.sin(time * particle.speed + particle.phase) * 1.25;
          const driftY = Math.cos(time * particle.speed * 0.7 + particle.phase) * 1.25;
          particle.x += (targetX + driftX - particle.x) * 0.12;
          particle.y += (targetY + driftY - particle.y) * 0.12;
        }

        const isSelected = particle.index === selectedIndex;
        let pointerGlow = 0;
        if (pointer.active) {
          const distance = Math.hypot(particle.x - pointer.x, particle.y - pointer.y);
          if (distance < 64) pointerGlow = (1 - distance / 64) * 0.8;
        }

        const twinkle = 0.75 + Math.sin(time * particle.speed + particle.phase) * 0.25;
        context.shadowBlur = isSelected || pointerGlow > 0.25 ? 12 : 0;
        context.shadowColor = '#ffd76a';
        if (isSelected) {
          drawStar(particle.x, particle.y, 6.5, '#ffd76a');
        } else {
          context.beginPath();
          context.arc(particle.x, particle.y, particle.size + pointerGlow, 0, TAU);
          context.fillStyle = `rgba(${pointerGlow > 0.25 ? '255, 215, 106' : '164, 186, 249'}, ${Math.min(1, particle.alpha * twinkle + pointerGlow)})`;
          context.fill();
        }
      });

      context.shadowBlur = 0;
      if (!reducedMotion && visible) frame = requestAnimationFrame(draw);
    }

    function personNumber(index) {
      return Math.max(1, stargazers.length - index);
    }

    function showPerson(index) {
      if (!stargazers.length || selectedIndex === index) return;
      const personIndex = Math.min(stargazers.length - 1, Math.floor(index / PARTICLE_COUNT * stargazers.length));
      const person = stargazers[personIndex];
      const profileUrl = safeUrl(person.html_url);
      const avatarUrl = safeUrl(person.avatar_url);
      selectedIndex = index;

      label.textContent = `Stargazer #${personNumber(personIndex)}`;
      title.textContent = `@${person.login}`;
      text.textContent = 'Thank you for being part of the OpenEverest constellation.';

      if (avatarUrl) {
        avatar.src = avatarUrl;
        avatar.alt = `${person.login}'s GitHub avatar`;
        avatar.hidden = false;
      }
      if (profileUrl) {
        link.href = profileUrl;
        link.textContent = 'View GitHub profile';
      }
      if (reducedMotion) draw(performance.now());
    }

    function nearestParticle(x, y, hitRadius = 18) {
      let nearest = -1;
      let distance = hitRadius;
      particles.forEach((particle, index) => {
        const nextDistance = Math.hypot(particle.x - x, particle.y - y);
        if (nextDistance < distance) {
          nearest = index;
          distance = nextDistance;
        }
      });
      return nearest;
    }

    function handlePointer(event) {
      if (selectionLocked && event.type === 'pointermove') return;

      const rect = canvas.getBoundingClientRect();
      pointer = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        active: true,
      };
      if (!reducedMotion && performance.now() - startedAt < 1600) return;
      const index = nearestParticle(pointer.x, pointer.y, event.type === 'pointerdown' ? 30 : 18);
      if (index >= 0) {
        showPerson(index);
        if (event.type === 'pointerdown') {
          selectionLocked = true;
          hint.textContent = 'Profile selected — click empty space to unlock';
        }
      } else if (event.type === 'pointerdown') {
        selectionLocked = false;
        selectedIndex = -1;
        label.textContent = `${stargazers.length.toLocaleString()} stargazers`;
        title.textContent = 'Find yourself among the stars';
        text.textContent = 'Each point represents someone who starred OpenEverest on GitHub.';
        avatar.hidden = true;
        avatar.removeAttribute('src');
        link.href = 'https://github.com/openeverest/openeverest';
        link.textContent = 'View OpenEverest on GitHub';
        hint.textContent = 'Hover a star or click to select';
        if (reducedMotion) draw(performance.now());
      }
    }

    async function loadStargazers() {
      try {
        const response = await fetch(root.dataset.stargazersUrl, { cache: 'no-cache' });
        if (!response.ok) throw new Error(`Snapshot request failed: ${response.status}`);
        const data = await response.json();
        stargazers = Array.isArray(data.users) ? data.users : [];
        if (!stargazers.length) throw new Error('Snapshot contains no stargazers.');
        hint.textContent = 'Hover or tap a star';
        label.textContent = `${stargazers.length.toLocaleString()} stargazers`;
      } catch (error) {
        console.error('Unable to load stargazers for the constellation.', error);
        hint.textContent = 'Thank you for supporting OpenEverest';
        label.textContent = '1,000 stargazers';
        title.textContent = 'One thousand stars, one community';
        text.textContent = 'Individual stargazer profiles are temporarily unavailable.';
        link.href = 'https://github.com/openeverest/openeverest';
        link.textContent = 'View OpenEverest on GitHub';
      }
    }

    canvas.addEventListener('pointermove', handlePointer);
    canvas.addEventListener('pointerdown', handlePointer);
    canvas.addEventListener('pointerleave', () => {
      pointer.active = false;
    });

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !frame && !reducedMotion) frame = requestAnimationFrame(draw);
        else if (!visible && frame) {
          cancelAnimationFrame(frame);
          frame = 0;
        }
      }).observe(root);
    }

    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);

    resize();
    loadStargazers();
    if (reducedMotion) draw(performance.now());
    else frame = requestAnimationFrame(draw);
  }

  document.querySelectorAll('[data-star-constellation]').forEach(init);
})();
