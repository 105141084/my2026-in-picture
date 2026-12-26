(() => {
  "use strict";

  const yearData = window.YEAR_DATA;
  const manifest = window.PHOTO_MANIFEST;

  if (!yearData || !manifest) {
    console.error("YEAR_DATA or PHOTO_MANIFEST is missing.");
    return;
  }

  const photos = manifest.photos || [];
  const loopPhotos = manifest.loopPhotos || [];
  const photoCatalog = [...photos, ...loopPhotos];
  const chapters = manifest.chapters || [];
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const homePhotoIds = [
    "graduation-01",
    "yunnan-01",
    "concert-02",
    "osaka-03",
    "city-walks-02",
    "city-walks-07",
    "beijing-03",
    "city-walks-06",
    "concert-01",
    "city-walks-09",
    "beijing-08",
    "beijing-04",
    "yunnan-07",
  ];

  const state = {
    activeView: "",
    activeChapter: null,
    chapterPhotos: [],
    dialogPhotos: [],
    dialogSource: "",
    currentPhotoIndex: 0,
    dragging: false,
    dragStartX: 0,
    dragStartScroll: 0,
    suppressClickUntil: 0,
    railFrame: null,
    toastTimer: null,
    bgmEnabled: true,
    homeIntroTimeline: null,
    homeIntroActive: false,
    homePhotoMotion: null,
    homeTitleMotion: null,
    homePhotoLoopTimeline: null,
    chapterTransitioning: false,
    chapterWheelLockedUntil: 0,
    chapterPointer: null,
    galleryFrame: null,
    zoomPhotos: [],
    zoomReady: false,
    zoomRenderedIndex: -1,
    zoomLastFrameKey: "",
    zoomCycle: 0,
    zoomRandomTargets: new Map(),
    zoomLayerElements: [],
    zoomScrollFrame: null,
    zoomAutoPlaying: false,
    zoomAutoFrame: null,
    zoomAutoLast: 0,
    zoomStartTimer: null,
    vortexPhotos: [],
    vortexIndex: 0,
    vortexQueue: [],
    vortexHistory: [],
    vortexPlaying: !reduceMotion,
    vortexFrame: null,
    vortexLastTime: 0,
    vortexPhase: 0,
    vortexScroll: 0,
    vortexAutoLast: 0,
    vortexSwitchTimer: null,
    vortexHitBoxes: [],
    vortexImages: new Map(),
    vortexLoaded: 0,
    vortexViewportWidth: 0,
    vortexViewportHeight: 0,
    vortexResizeObserver: null,
    vortexWasPlayingBeforeDialog: false,
  };

  const elements = {
    homeView: document.querySelector("#homeView"),
    directoryView: document.querySelector("#directoryView"),
    zoomView: document.querySelector("#zoomView"),
    allPhotosView: document.querySelector("#allPhotosView"),
    chapterView: document.querySelector("#chapterView"),
    homeCollage: document.querySelector("#homeCollage"),
    homeCenter: document.querySelector(".home-center"),
    startComposition: document.querySelector(".start-composition"),
    poemLines: [...document.querySelectorAll(".poem-line")],
    poemChars: [...document.querySelectorAll(".poem-char > span")],
    homeMeta: document.querySelector(".home-meta"),
    startButton: document.querySelector("#startButton"),
    chapterTrack: document.querySelector("#chapterTrack"),
    railProgress: document.querySelector("#railProgress"),
    railCount: document.querySelector("#railCount"),
    railPrev: document.querySelector("#railPrev"),
    railNext: document.querySelector("#railNext"),
    zoomScroll: document.querySelector("#zoomScroll"),
    zoomScrollTrack: document.querySelector("#zoomScrollTrack"),
    zoomBase: document.querySelector("#zoomBase"),
    zoomLayers: document.querySelector("#zoomLayers"),
    zoomStage: document.querySelector("#zoomStage"),
    zoomSequence: document.querySelector("#zoomSequence"),
    zoomProgressBar: document.querySelector("#zoomProgressBar"),
    zoomTransitionCounter: document.querySelector(
      "#zoomTransitionCounter",
    ),
    zoomPercent: document.querySelector("#zoomPercent"),
    zoomPhotoCounter: document.querySelector("#zoomPhotoCounter"),
    zoomPhotoLabel: document.querySelector("#zoomPhotoLabel"),
    zoomPlayToggle: document.querySelector("#zoomPlayToggle"),
    zoomPlayText: document.querySelector(".zoom-play__text"),
    zoomReplay: document.querySelector("#zoomReplay"),
    vortexLayout: document.querySelector(".vortex-layout"),
    vortexFrame: document.querySelector("#vortexFrame"),
    vortexCanvas: document.querySelector("#vortexCanvas"),
    vortexCenterMedia: document.querySelector("#vortexCenterMedia"),
    vortexPhotoButton: document.querySelector("#vortexPhotoButton"),
    vortexCenterImage: document.querySelector("#vortexCenterImage"),
    vortexPhotoNumber: document.querySelector("#vortexPhotoNumber"),
    vortexIndexStamp: document.querySelector("#vortexIndexStamp"),
    vortexChapter: document.querySelector("#vortexChapter"),
    vortexCounter: document.querySelector("#vortexCounter"),
    vortexQuote: document.querySelector("#vortexQuote"),
    vortexPrev: document.querySelector("#vortexPrev"),
    vortexNext: document.querySelector("#vortexNext"),
    vortexPlayToggle: document.querySelector("#vortexPlayToggle"),
    vortexPlayText: document.querySelector(".vortex-play__text"),
    vortexProgressLabel: document.querySelector("#vortexProgressLabel"),
    vortexProgressBar: document.querySelector("#vortexProgressBar"),
    chapterIndex: document.querySelector("#chapterIndex"),
    chapterKicker: document.querySelector("#chapterKicker"),
    chapterTitle: document.querySelector("#chapterTitle"),
    chapterDescription: document.querySelector("#chapterDescription"),
    chapterStage: document.querySelector("#chapterStage"),
    chapterGallery: document.querySelector("#chapterGallery"),
    chapterSlideCounter: document.querySelector("#chapterSlideCounter"),
    chapterSlidePrev: document.querySelector("#chapterSlidePrev"),
    chapterSlideNext: document.querySelector("#chapterSlideNext"),
    chapterEmpty: document.querySelector("#chapterEmpty"),
    chapterCount: document.querySelector("#chapterCount"),
    photoDialog: document.querySelector("#photoDialog"),
    dialogImage: document.querySelector("#dialogImage"),
    photoIndex: document.querySelector("#photoIndex"),
    photoTitle: document.querySelector("#photoTitle"),
    photoCaption: document.querySelector("#photoCaption"),
    photoChapter: document.querySelector("#photoChapter"),
    photoLocation: document.querySelector("#photoLocation"),
    dialogClose: document.querySelector("#dialogClose"),
    photoPrev: document.querySelector("#photoPrev"),
    photoNext: document.querySelector("#photoNext"),
    toast: document.querySelector("#toast"),
    bgmAudio: document.querySelector("#bgmAudio"),
    bgmToggles: [],
  };

  const getPhoto = (id) => photoCatalog.find((photo) => photo.id === id);
  const getChapter = (slug) =>
    chapters.find((chapter) => chapter.slug === slug);
  const getPhotoMood = (photo) =>
    (photo &&
      yearData.photoMoods?.[`${photo.location}/${photo.originalName}`]) ||
    (photo && yearData.photoMoods?.[photo.originalName]) ||
    photo?.caption ||
    "";

  const chapterOrder = new Map(
    chapters.map((chapter, index) => [chapter.slug, index]),
  );
  const allPhotos = [...photos].sort((a, b) => {
    const chapterDelta =
      (chapterOrder.get(a.chapter) ?? Number.MAX_SAFE_INTEGER) -
      (chapterOrder.get(b.chapter) ?? Number.MAX_SAFE_INTEGER);
    return chapterDelta || photos.indexOf(a) - photos.indexOf(b);
  });
  state.vortexPhotos = allPhotos;

  const chapterGooey = {
    gl: null,
    program: null,
    buffer: null,
    uniforms: {},
    currentTexture: null,
    nextTexture: null,
    token: 0,
    ready: false,
    hover: 0,
    progress: 0,
    mouseX: 0.5,
    mouseY: 0.5,
  };

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message);
    }
    return shader;
  }

  function createChapterGooeyProgram(gl) {
    const vertexSource = `
      attribute vec2 a_position;
      varying vec2 v_uv;

      void main() {
        v_uv = a_position * 0.5 + 0.5;
        gl_Position = vec4(a_position, 0.0, 1.0);
      }
    `;
    const fragmentSource = `
      precision highp float;

      varying vec2 v_uv;
      uniform sampler2D u_current;
      uniform sampler2D u_next;
      uniform vec2 u_resolution;
      uniform vec2 u_mouse;
      uniform float u_time;
      uniform float u_hover;
      uniform float u_progress;

      float hash(vec2 point) {
        return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 point) {
        vec2 cell = floor(point);
        vec2 local = fract(point);
        local = local * local * (3.0 - 2.0 * local);
        float a = hash(cell);
        float b = hash(cell + vec2(1.0, 0.0));
        float c = hash(cell + vec2(0.0, 1.0));
        float d = hash(cell + vec2(1.0, 1.0));
        return mix(mix(a, b, local.x), mix(c, d, local.x), local.y);
      }

      float fbm(vec2 point) {
        float value = 0.0;
        float amplitude = 0.55;
        for (int index = 0; index < 4; index++) {
          value += noise(point) * amplitude;
          point = point * 2.03 + vec2(8.7, 3.1);
          amplitude *= 0.5;
        }
        return value;
      }

      void main() {
        float time = u_time * 0.18;
        float grain = fbm(v_uv * vec2(5.5, 7.2) + vec2(time, -time * 0.7));
        vec2 aspect = vec2(
          u_resolution.x / max(u_resolution.y, 1.0),
          1.0
        );
        vec2 delta = vec2(
          (v_uv.x - u_mouse.x) * aspect.x,
          v_uv.y - u_mouse.y
        );

        float radius = 0.19 + grain * 0.045;
        float hoverMask = 1.0 - smoothstep(
          radius,
          radius + 0.055,
          length(delta)
        );
        hoverMask *= u_hover;

        float radial = length(v_uv - vec2(0.5)) / 0.78;
        float progressEdge = radial + grain * 0.16;
        float transitionMask = 1.0 - smoothstep(
          max(0.0, u_progress - 0.08),
          min(1.2, u_progress + 0.18),
          progressEdge
        );
        transitionMask *= step(0.0001, u_progress);

        float reveal = clamp(max(hoverMask, transitionMask), 0.0, 1.0);
        vec2 liquid = normalize(v_uv - u_mouse + vec2(0.0001));
        vec2 warp = liquid * hoverMask * 0.055;
        warp += vec2(
          sin(v_uv.y * 18.0 + time * 3.0),
          cos(v_uv.x * 16.0 - time * 2.4)
        ) * transitionMask * 0.014;

        vec4 currentImage = texture2D(u_current, v_uv);
        vec4 nextImage = texture2D(u_next, clamp(v_uv + warp, 0.0, 1.0));
        float edge = smoothstep(0.075, 0.0, abs(reveal - 0.55));
        vec3 color = mix(currentImage.rgb, nextImage.rgb, reveal);
        color += edge * 0.07;
        float alpha = max(reveal, step(0.0001, u_progress));

        gl_FragColor = vec4(color, alpha);
      }
    `;
    const vertexShader = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    return program;
  }

  function loadChapterTexture(gl, photo) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        const texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        );
        resolve(texture);
      };
      image.onerror = () => reject(new Error(`Unable to load ${photo.thumb}`));
      image.src = photo.thumb;
    });
  }

  function resizeChapterGooeyCanvas() {
    if (!chapterGooey.gl) return;
    const { width, height } =
      elements.chapterGooeyCanvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const nextWidth = Math.max(1, Math.round(width * ratio));
    const nextHeight = Math.max(1, Math.round(height * ratio));
    if (
      elements.chapterGooeyCanvas.width !== nextWidth ||
      elements.chapterGooeyCanvas.height !== nextHeight
    ) {
      elements.chapterGooeyCanvas.width = nextWidth;
      elements.chapterGooeyCanvas.height = nextHeight;
      chapterGooey.gl.viewport(0, 0, nextWidth, nextHeight);
    }
  }

  async function prepareChapterGooeyPair(currentPhoto, nextPhoto) {
    const gl = chapterGooey.gl;
    if (!gl || !currentPhoto) return false;
    const token = ++chapterGooey.token;
    try {
      const [currentTexture, nextTexture] = await Promise.all([
        loadChapterTexture(gl, currentPhoto),
        loadChapterTexture(gl, nextPhoto || currentPhoto),
      ]);
      if (token !== chapterGooey.token) {
        gl.deleteTexture(currentTexture);
        gl.deleteTexture(nextTexture);
        return false;
      }
      if (chapterGooey.currentTexture) {
        gl.deleteTexture(chapterGooey.currentTexture);
      }
      if (chapterGooey.nextTexture) {
        gl.deleteTexture(chapterGooey.nextTexture);
      }
      chapterGooey.currentTexture = currentTexture;
      chapterGooey.nextTexture = nextTexture;
      chapterGooey.ready = true;
      resizeChapterGooeyCanvas();
      return true;
    } catch (error) {
      console.warn("Gooey transition unavailable:", error);
      return false;
    }
  }

  function renderChapterGooey(now) {
    window.requestAnimationFrame(renderChapterGooey);
    const gooey = chapterGooey;
    if (
      !gooey.ready ||
      !gooey.gl ||
      state.activeView !== "chapter" ||
      !gooey.currentTexture ||
      !gooey.nextTexture
    ) {
      return;
    }
    const gl = gooey.gl;
    resizeChapterGooeyCanvas();
    gl.useProgram(gooey.program);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, gooey.currentTexture);
    gl.uniform1i(gooey.uniforms.current, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, gooey.nextTexture);
    gl.uniform1i(gooey.uniforms.next, 1);
    gl.uniform2f(
      gooey.uniforms.resolution,
      elements.chapterGooeyCanvas.width,
      elements.chapterGooeyCanvas.height,
    );
    gl.uniform2f(gooey.uniforms.mouse, gooey.mouseX, gooey.mouseY);
    gl.uniform1f(gooey.uniforms.time, (now || 0) / 1000);
    gl.uniform1f(gooey.uniforms.hover, gooey.hover);
    gl.uniform1f(gooey.uniforms.progress, gooey.progress);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function setupChapterGooey() {
    if (reduceMotion) return;
    const canvas = elements.chapterGooeyCanvas;
    const gl =
      canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: false,
      }) || canvas.getContext("experimental-webgl");
    if (!gl) return;
    try {
      const program = createChapterGooeyProgram(gl);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([
          -1, -1, 1, -1, -1, 1,
          -1, 1, 1, -1, 1, 1,
        ]),
        gl.STATIC_DRAW,
      );
      const position = gl.getAttribLocation(program, "a_position");
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      chapterGooey.gl = gl;
      chapterGooey.program = program;
      chapterGooey.buffer = buffer;
      chapterGooey.uniforms = {
        current: gl.getUniformLocation(program, "u_current"),
        next: gl.getUniformLocation(program, "u_next"),
        resolution: gl.getUniformLocation(program, "u_resolution"),
        mouse: gl.getUniformLocation(program, "u_mouse"),
        time: gl.getUniformLocation(program, "u_time"),
        hover: gl.getUniformLocation(program, "u_hover"),
        progress: gl.getUniformLocation(program, "u_progress"),
      };
      window.requestAnimationFrame(renderChapterGooey);
    } catch (error) {
      console.warn("Unable to initialize gooey shader:", error);
      chapterGooey.gl = null;
    }
  }

  function getHomePhotoElements() {
    return [...elements.homeCollage.querySelectorAll(".home-photo")];
  }

  function stopHomePhotoMotion() {
    if (!state.homePhotoMotion) return;
    state.homePhotoMotion.revert();
    state.homePhotoMotion = null;
  }

  function stopHomeTitleMotion() {
    if (!state.homeTitleMotion) return;
    state.homeTitleMotion.revert();
    state.homeTitleMotion = null;
  }

  function stopHomeIntro() {
    state.homeIntroTimeline?.kill();
    state.homeIntroTimeline = null;
    state.homePhotoLoopTimeline?.kill();
    state.homePhotoLoopTimeline = null;
    stopHomePhotoMotion();
    stopHomeTitleMotion();
    state.homeIntroActive = false;

    if (window.gsap) {
      const photoElements = getHomePhotoElements();
      const titleElements = [
        elements.startComposition,
        ...elements.poemLines,
        ...elements.poemChars,
        elements.startButton,
      ];
      window.gsap.killTweensOf([
        ...photoElements,
        ...titleElements,
        elements.homeCenter,
        elements.homeMeta,
      ]);
      window.gsap.set(photoElements, {
        clearProps: "transform,opacity,visibility,transformOrigin",
      });
      window.gsap.set([elements.homeCenter, elements.homeMeta], {
        clearProps: "transform,opacity,visibility",
      });
      window.gsap.set(titleElements, {
        clearProps:
          "transform,opacity,visibility,transformOrigin,perspective,transformPerspective",
      });
    }

    document.body.classList.remove("is-intro-playing");
  }

  function revealHomeStatic() {
    document.body.classList.add("is-ready");
    if (!window.gsap) return;
    window.gsap.set([elements.homeCenter, elements.homeMeta], {
      autoAlpha: 1,
      x: 0,
      y: 0,
      scale: 1,
    });
    window.gsap.set(elements.homeCollage.querySelectorAll(".home-photo"), {
      autoAlpha: 1,
      x: 0,
      y: 0,
      scale: 1,
    });
    window.gsap.set(
      [
        elements.startComposition,
        ...elements.poemLines,
        ...elements.poemChars,
        elements.startButton,
      ],
      {
        clearProps:
          "transform,opacity,visibility,transformOrigin,perspective,transformPerspective",
      },
    );
  }

  function startHomePhotoMotion(photoElements, finalRotations) {
    if (!window.gsap || state.homePhotoMotion) return;

    state.homePhotoMotion = window.gsap.matchMedia();
    state.homePhotoMotion.add("(prefers-reduced-motion: no-preference)", () => {
      const loops = photoElements.map((photo, index) => {
        const direction = index % 2 === 0 ? 1 : -1;
        return window.gsap.to(photo, {
          x: direction * (4 + (index % 3) * 2.5),
          y: direction * -(5 + (index % 4) * 2),
          scale: 1 + (0.025 + (index % 3) * 0.015) / 2,
          rotation:
            finalRotations[index] + direction * (2 + (index % 5) * 0.3),
          rotationY: direction * (11 + (index % 5) * 2.5),
          duration: 2.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      });

      return () => loops.forEach((loop) => loop.kill());
    });
  }

  function startHomeTitleMotion() {
    if (!window.gsap || state.homeTitleMotion) return;

    const finalCharOffsets = elements.poemChars.map(
      (character) => Number(window.gsap.getProperty(character, "y")) || 0,
    );
    state.homeTitleMotion = window.gsap.matchMedia();
    state.homeTitleMotion.add("(prefers-reduced-motion: no-preference)", () => {
      const loops = [
        window.gsap.to(elements.startComposition, {
          y: -6,
          scale: 1.018,
          rotation: -0.45,
          duration: 2.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }),
        window.gsap.to(elements.poemChars, {
          y: (index) => finalCharOffsets[index] + (index % 2 === 0 ? -2.2 : 2.2),
          duration: 2.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.018,
        }),
        window.gsap.to(elements.startButton, {
          y: -3,
          scale: 1.035,
          duration: 2.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        }),
      ];

      return () => loops.forEach((loop) => loop.kill());
    });
  }

  function playHomeIntro() {
    if (state.activeView !== "home") return;

    stopHomeIntro();
    state.homeIntroActive = true;
    const photoElements = getHomePhotoElements();

    if (!window.gsap || reduceMotion || !photoElements.length) {
      revealHomeStatic();
      return;
    }

    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;
    const finalRotations = photoElements.map((photo) => {
      const rawRotation = window
        .getComputedStyle(photo)
        .getPropertyValue("--rotation")
        .trim();
      return Number.parseFloat(rawRotation) || 0;
    });

    document.body.classList.add("is-intro-playing", "is-ready");
    window.gsap.set([elements.homeCenter, elements.homeMeta], {
      autoAlpha: 0,
    });
    const finalLineRotations = elements.poemLines.map(
      (line) => Number(window.gsap.getProperty(line, "rotation")) || 0,
    );
    const finalCharOffsets = elements.poemChars.map(
      (character) => Number(window.gsap.getProperty(character, "y")) || 0,
    );
    window.gsap.set(elements.startComposition, {
      y: 34,
      scale: 0.88,
      rotationX: 10,
      transformPerspective: 900,
      transformOrigin: "50% 55%",
    });
    window.gsap.set(elements.poemLines, {
      y: (index) => 24 + index * 10,
      rotation: (index) =>
        finalLineRotations[index] + (index === 0 ? -4.5 : 4.5),
    });
    window.gsap.set(elements.poemChars, {
      autoAlpha: 0,
      y: (index) => finalCharOffsets[index] + 16 + (index % 4) * 3,
      rotation: (index) => (index % 2 === 0 ? -7 : 7),
    });
    window.gsap.set(elements.startButton, {
      y: 20,
      scale: 0.78,
      rotation: -2,
    });

    const photoStartStates = photoElements.map((photo, index) => {
      const bounds = photo.getBoundingClientRect();
      const direction = index % 2 === 0 ? 1 : -1;
      const startState = {
        x:
          viewportCenterX -
          (bounds.left + bounds.width / 2),
        y: viewportCenterY - (bounds.top + bounds.height / 2),
        scale: 1.08 + (index % 4) * 0.06,
        rotation: finalRotations[index] + direction * (5 + index * 0.8),
        autoAlpha: 1,
        rotationY: direction * (10 + (index % 4) * 1.5),
      };
      window.gsap.set(photo, {
        ...startState,
        transformOrigin: "50% 50%",
        force3D: true,
      });
      return startState;
    });

    const anchorPhotos = photoElements.slice(0, 3);
    const timeline = window.gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        state.homeIntroTimeline = null;
        startHomePhotoLoop(photoElements, finalRotations, photoStartStates);
      },
    });

    state.homeIntroTimeline = timeline;
    timeline
      .to(
        anchorPhotos,
        {
          scale: "+=0.0065",
          duration: 0.38,
          stagger: 0.09,
        },
        0,
      )
      .to(
        anchorPhotos,
        {
          scale: "+=0.004",
          rotation: "+=0.65",
          duration: 0.5,
          repeat: 4,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.08,
        },
        0.2,
      )
      .addLabel("burst", 3)
      .to(
        photoElements,
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: (index) => finalRotations[index],
          rotationY: 0,
          autoAlpha: 1,
          duration: 0.9,
          ease: "expo.out",
          stagger: { amount: 0.34, from: "random" },
          overwrite: "auto",
        },
        "burst",
      )
      .to(
        elements.homeCenter,
        {
          autoAlpha: 1,
          duration: 0.9,
          ease: "power3.out",
        },
        "burst+=0.72",
      )
      .to(
        elements.startComposition,
        {
          y: 0,
          scale: 1,
          rotationX: 0,
          duration: 1.05,
          ease: "back.out(1.35)",
        },
        "burst+=0.72",
      )
      .to(
        elements.poemLines,
        {
          y: 0,
          rotation: (index) => finalLineRotations[index],
          duration: 0.72,
          stagger: 0.08,
          ease: "back.out(1.5)",
        },
        "burst+=0.76",
      )
      .to(
        elements.poemChars,
        {
          autoAlpha: 1,
          y: (index) => finalCharOffsets[index],
          rotation: 0,
          duration: 0.58,
          stagger: 0.018,
          ease: "back.out(1.8)",
        },
        "burst+=0.82",
      )
      .to(
        elements.startButton,
        {
          y: 0,
          scale: 1,
          rotation: 0,
          duration: 0.68,
          ease: "back.out(2.4)",
        },
        "burst+=1.12",
      )
      .to(
        elements.homeMeta,
        {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 0.55,
          ease: "power2.out",
        },
        "burst+=0.9",
      )
      .addLabel("settle", 9.8)
      .to(
        photoElements,
        {
          x: (index) => photoStartStates[index].x,
          y: (index) => photoStartStates[index].y,
          scale: (index) => photoStartStates[index].scale,
          rotation: (index) => photoStartStates[index].rotation,
          rotationY: (index) => photoStartStates[index].rotationY,
          autoAlpha: (index) => photoStartStates[index].autoAlpha,
          duration: 0.85,
          ease: "power3.inOut",
          stagger: { amount: 0.1, from: "center" },
          overwrite: "auto",
        },
        "settle",
      );
  }

  function startHomePhotoLoop(photoElements, finalRotations, photoStartStates) {
    if (!window.gsap || state.homePhotoLoopTimeline) return;

    const anchorPhotos = photoElements.slice(0, 3);
    const timeline = window.gsap.timeline({
      repeat: -1,
      repeatDelay: 0,
    });
    state.homePhotoLoopTimeline = timeline;

    timeline
      .to(
        anchorPhotos,
        {
          scale: "+=0.0065",
          duration: 0.38,
          ease: "power3.out",
          stagger: 0.09,
        },
        0,
      )
      .to(
        anchorPhotos,
        {
          scale: "+=0.004",
          rotation: "+=0.65",
          duration: 0.5,
          repeat: 4,
          yoyo: true,
          ease: "sine.inOut",
          stagger: 0.08,
        },
        0.2,
      )
      .addLabel("burst", 3)
      .to(
        photoElements,
        {
          x: 0,
          y: 0,
          scale: 1,
          rotation: (index) => finalRotations[index],
          rotationY: 0,
          autoAlpha: 1,
          duration: 0.9,
          ease: "expo.out",
          stagger: { amount: 0.34, from: "random" },
          overwrite: "auto",
        },
        "burst",
      )
      .addLabel("holdEnd", 9.24)
      .to(
        photoElements,
        {
          x: (index) => photoStartStates[index].x,
          y: (index) => photoStartStates[index].y,
          scale: (index) => photoStartStates[index].scale,
          rotation: (index) => photoStartStates[index].rotation,
          rotationY: (index) => photoStartStates[index].rotationY,
          autoAlpha: (index) => photoStartStates[index].autoAlpha,
          duration: 0.85,
          ease: "power3.inOut",
          stagger: { amount: 0.1, from: "center" },
          overwrite: "auto",
        },
        "holdEnd",
      );
  }

  function createHomeCollage() {
    const decorations = [
      "",
      "home-photo--rough-right",
      "home-photo--taped",
      "home-photo--rough-right",
      "",
      "",
      "home-photo--taped home-photo--taped-right",
      "",
      "",
      "home-photo--taped home-photo--taped-bottom",
      "home-photo--rough-right",
      "home-photo--taped",
      "home-photo--taped home-photo--taped-right",
    ];
    const markup = homePhotoIds
      .map((id, index) => {
        const photo = getPhoto(id);
        if (!photo) return "";
        const classes = [
          `home-photo`,
          `photo-slot-${index + 1}`,
          decorations[index],
        ]
          .filter(Boolean)
          .join(" ");
        return `
          <figure class="${classes}">
            <img src="${photo.thumb}" alt="" loading="${index < 4 ? "eager" : "lazy"}" decoding="async" />
          </figure>
        `;
      })
      .join("");

    elements.homeCollage.innerHTML = markup;
  }

  function renderDirectory() {
    const markup = chapters
      .map((chapter, index) => {
        const chapterPhotos = photos.filter(
          (photo) => photo.chapter === chapter.slug,
        );
        const cover =
          chapterPhotos.find((photo) => photo.src === chapter.cover) ||
          chapterPhotos[0];
        const indexLabel = String(index + 1).padStart(2, "0");

        if (chapter.reserved) {
          return `
            <li class="chapter-card chapter-card--reserved">
              <button class="chapter-card__button" type="button" data-chapter="${chapter.slug}" aria-label="查看${escapeHtml(chapter.title)}，照片整理中">
                <span class="chapter-visual">
                  <span class="reserved-copy">
                    <strong>待补入</strong>
                    <span>YUNNAN / COMING SOON</span>
                  </span>
                </span>
                <span class="chapter-number">${indexLabel}</span>
                <span class="chapter-card__label">
                  <span class="chapter-card__title">${escapeHtml(chapter.title)}</span>
                  <span class="chapter-card__meta">RESERVED CHAPTER</span>
                  <span class="chapter-card__enter">查看空章节</span>
                </span>
              </button>
            </li>
          `;
        }

        return `
          <li class="chapter-card">
            <button class="chapter-card__button" type="button" data-chapter="${chapter.slug}" aria-label="进入${escapeHtml(chapter.title)}，${chapter.count} 张照片">
              <span class="chapter-visual">
                <img class="chapter-base-image" src="${cover.thumb}" alt="" loading="lazy" decoding="async" />
              </span>
              <span class="chapter-number">${indexLabel}</span>
              <span class="chapter-card__label">
                <span class="chapter-card__title">${escapeHtml(chapter.title)}</span>
                <span class="chapter-card__meta">${String(chapter.count).padStart(2, "0")} FRAMES</span>
                <span class="chapter-card__enter">进入章节</span>
              </span>
            </button>
          </li>
        `;
      })
      .join("");

    elements.chapterTrack.innerHTML = markup;
    bindDirectoryCards();
    updateRailProgress();
  }

  function bindDirectoryCards() {
    elements.chapterTrack.querySelectorAll(".chapter-card").forEach((card) => {
      const button = card.querySelector("[data-chapter]");
      button.addEventListener("click", (event) => {
        if (Date.now() < state.suppressClickUntil) {
          event.preventDefault();
          return;
        }
        openChapter(button.dataset.chapter, true);
      });
    });
  }

  function updateRailProgress() {
    const maxScroll =
      elements.chapterTrack.scrollWidth - elements.chapterTrack.clientWidth;
    const percent =
      maxScroll <= 0
        ? 100
        : Math.max(12, (elements.chapterTrack.scrollLeft / maxScroll) * 100);
    elements.railProgress.style.width = `${Math.min(100, percent)}%`;

    const cards = [...elements.chapterTrack.querySelectorAll(".chapter-card")];
    if (!cards.length) return;
    const trackCenter =
      elements.chapterTrack.scrollLeft + elements.chapterTrack.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const distance = Math.abs(
        card.offsetLeft + card.offsetWidth / 2 - trackCenter,
      );
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });
    elements.railCount.textContent = `${String(closestIndex + 1).padStart(2, "0")} / ${String(cards.length).padStart(2, "0")}`;
  }

  function setupRailInteractions() {
    let wheelLockedUntil = 0;
    elements.chapterTrack.addEventListener(
      "wheel",
      (event) => {
        if (
          elements.chapterTrack.scrollWidth <= elements.chapterTrack.clientWidth
        )
          return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        event.preventDefault();
        if (Math.abs(event.deltaY) < 4 || Date.now() < wheelLockedUntil) return;
        scrollByCard(event.deltaY > 0 ? 1 : -1);
        wheelLockedUntil = Date.now() + (reduceMotion ? 180 : 420);
      },
      { passive: false },
    );

    elements.chapterTrack.addEventListener("scroll", () => {
      if (state.railFrame) return;
      state.railFrame = requestAnimationFrame(() => {
        state.railFrame = null;
        updateRailProgress();
      });
    });

    let pointerId = null;
    let pointerPressed = false;
    let dragging = false;
    elements.chapterTrack.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      pointerPressed = true;
      dragging = false;
      state.dragStartX = event.clientX;
      state.dragStartScroll = elements.chapterTrack.scrollLeft;
    });

    elements.chapterTrack.addEventListener("pointermove", (event) => {
      if (!pointerPressed || pointerId !== event.pointerId) return;
      const delta = event.clientX - state.dragStartX;
      if (!dragging && Math.abs(delta) <= 7) return;
      if (!dragging) {
        dragging = true;
        elements.chapterTrack.setPointerCapture(pointerId);
        elements.chapterTrack.classList.add("is-dragging");
        state.suppressClickUntil = Date.now() + 220;
      }
      elements.chapterTrack.scrollLeft = state.dragStartScroll - delta;
    });

    const endDrag = (event) => {
      if (!pointerPressed || pointerId !== event.pointerId) return;
      if (dragging) state.suppressClickUntil = Date.now() + 220;
      pointerPressed = false;
      dragging = false;
      pointerId = null;
      elements.chapterTrack.classList.remove("is-dragging");
    };
    elements.chapterTrack.addEventListener("pointerup", endDrag);
    elements.chapterTrack.addEventListener("pointercancel", endDrag);

    const scrollByCard = (direction) => {
      const firstCard = elements.chapterTrack.querySelector(".chapter-card");
      const distance = firstCard
        ? firstCard.getBoundingClientRect().width + 36
        : window.innerWidth * 0.7;
      elements.chapterTrack.scrollBy({
        left: direction * distance,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    };
    elements.railPrev.addEventListener("click", () => scrollByCard(-1));
    elements.railNext.addEventListener("click", () => scrollByCard(1));
  }

  function renderChapterGallery() {
    const total = state.chapterPhotos.length;
    if (!total) {
      elements.chapterGallery.innerHTML = "";
      elements.chapterGallery.hidden = true;
      elements.chapterEmpty.hidden = false;
      elements.chapterSlideCounter.textContent = "00 / 00";
      elements.chapterSlidePrev.disabled = true;
      elements.chapterSlideNext.disabled = true;
      state.currentPhotoIndex = 0;
      return;
    }

    elements.chapterGallery.hidden = false;
    elements.chapterEmpty.hidden = true;
    elements.chapterGallery.innerHTML = state.chapterPhotos
      .map((photo, index) => {
        const ratio = photo.width / photo.height;
        const sizeClass =
          ratio < 0.68
            ? "tall"
            : ratio < 0.9
              ? "portrait"
              : ratio < 1.1
                ? "square"
                : ratio > 1.55
                  ? "wide"
                  : "landscape";
        return `
          <li
            class="chapter-gallery-card chapter-gallery-card--${sizeClass}"
            style="--photo-ratio: ${photo.width} / ${photo.height};"
            data-photo-width="${photo.width}"
            data-photo-height="${photo.height}"
          >
            <button
              class="chapter-gallery-card__media"
              type="button"
              data-photo-index="${index}"
              aria-label="查看照片：${escapeHtml(getPhotoMood(photo))}"
            >
              <img
                class="chapter-gallery-card__image chapter-gallery-card__image--base"
                src="${photo.thumb}"
                alt="${escapeHtml(photo.title)}"
                width="${photo.width}"
                height="${photo.height}"
                loading="${index < 3 ? "eager" : "lazy"}"
                decoding="async"
              />
              <span class="chapter-gallery-card__number">${String(index + 1).padStart(2, "0")}</span>
              <span class="chapter-gallery-card__view" aria-hidden="true">VIEW LARGE ↗</span>
            </button>
            <div class="chapter-gallery-card__caption">
              <span class="chapter-gallery-card__meta">${escapeHtml(photo.location || "MEMORY")} / ${String(index + 1).padStart(2, "0")}</span>
              <p class="chapter-gallery-card__mood">${escapeHtml(getPhotoMood(photo))}</p>
            </div>
          </li>
        `;
      })
      .join("");
    elements.chapterGallery.scrollLeft = 0;
    updateChapterGalleryState();
  }

  function sizeChapterGalleryCards() {
    const cards = [
      ...elements.chapterGallery.querySelectorAll(".chapter-gallery-card"),
    ];
    if (!cards.length) return;
    const galleryHeight = elements.chapterGallery.clientHeight;
    const caption = cards[0].querySelector(
      ".chapter-gallery-card__caption",
    );
    const captionHeight =
      Number.parseFloat(window.getComputedStyle(caption).minHeight) || 112;
    const imageHeight = Math.max(160, galleryHeight - captionHeight - 4);
    const mobile = window.innerWidth <= 760;
    const compact = window.innerWidth <= 1100;
    cards.forEach((card) => {
      const photoWidth = Number(card.dataset.photoWidth) || 4;
      const photoHeight = Number(card.dataset.photoHeight) || 3;
      let maxWidth;
      if (mobile) {
        maxWidth = Math.min(window.innerWidth * 0.9, 430);
      } else if (card.classList.contains("chapter-gallery-card--tall")) {
        maxWidth = compact ? 250 : 330;
      } else if (
        card.classList.contains("chapter-gallery-card--portrait") ||
        card.classList.contains("chapter-gallery-card--square")
      ) {
        maxWidth = compact ? 280 : 410;
      } else if (card.classList.contains("chapter-gallery-card--landscape")) {
        maxWidth = compact ? 320 : 460;
      } else {
        maxWidth = compact ? 360 : 520;
      }
      const width = Math.min(
        maxWidth,
        imageHeight * (photoWidth / photoHeight),
      );
      card.style.width = `${width}px`;
      card.style.flexBasis = `${width}px`;
    });
  }

  function updateChapterGalleryState() {
    const cards = [...elements.chapterGallery.querySelectorAll(".chapter-gallery-card")];
    const total = cards.length;
    if (!total) return;
    const galleryLeft = elements.chapterGallery.getBoundingClientRect().left;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const distance = Math.abs(
        card.getBoundingClientRect().left - galleryLeft,
      );
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });
    state.currentPhotoIndex = closestIndex;
    elements.chapterSlideCounter.textContent = `${String(closestIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    elements.chapterSlidePrev.disabled = closestIndex <= 0;
    elements.chapterSlideNext.disabled = closestIndex >= total - 1;
  }

  function scrollChapterGalleryTo(index) {
    const cards = [...elements.chapterGallery.querySelectorAll(".chapter-gallery-card")];
    if (!cards.length) return;
    const targetIndex = Math.max(0, Math.min(cards.length - 1, index));
    const target = cards[targetIndex];
    const galleryBounds = elements.chapterGallery.getBoundingClientRect();
    const cardBounds = target.getBoundingClientRect();
    const paddingLeft =
      Number.parseFloat(
        window.getComputedStyle(elements.chapterGallery).paddingLeft,
      ) || 0;
    elements.chapterGallery.scrollTo({
      left:
        elements.chapterGallery.scrollLeft +
        cardBounds.left -
        galleryBounds.left -
        paddingLeft,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function scrollChapterGalleryBy(direction) {
    scrollChapterGalleryTo(state.currentPhotoIndex + direction);
  }

  function setupChapterInteractions() {
    elements.chapterSlidePrev.addEventListener("click", () =>
      scrollChapterGalleryBy(-1),
    );
    elements.chapterSlideNext.addEventListener("click", () =>
      scrollChapterGalleryBy(1),
    );

    elements.chapterGallery.addEventListener("click", (event) => {
      const media = event.target.closest("[data-photo-index]");
      if (!media || Date.now() < state.suppressClickUntil) return;
      openPhotoDialog(Number(media.dataset.photoIndex));
    });

    elements.chapterGallery.addEventListener("scroll", () => {
      if (state.galleryFrame) return;
      state.galleryFrame = window.requestAnimationFrame(() => {
        state.galleryFrame = null;
        updateChapterGalleryState();
      });
    });

    elements.chapterStage.addEventListener(
      "wheel",
      (event) => {
        if (state.chapterPhotos.length < 2) return;
        if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
        event.preventDefault();
        if (
          Math.abs(event.deltaY) < 4 ||
          Date.now() < state.chapterWheelLockedUntil
        ) {
          return;
        }
        state.chapterWheelLockedUntil =
          Date.now() + (reduceMotion ? 260 : 620);
        scrollChapterGalleryBy(event.deltaY > 0 ? 1 : -1);
      },
      { passive: false },
    );
    window.addEventListener("resize", () => {
      window.requestAnimationFrame(sizeChapterGalleryCards);
    });

    let pointerId = null;
    let pointerPressed = false;
    let dragging = false;
    let startX = 0;
    let startScroll = 0;
    elements.chapterGallery.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "touch") return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerId = event.pointerId;
      pointerPressed = true;
      dragging = false;
      startX = event.clientX;
      startScroll = elements.chapterGallery.scrollLeft;
    });
    elements.chapterGallery.addEventListener("pointermove", (event) => {
      if (!pointerPressed || pointerId !== event.pointerId) return;
      const delta = event.clientX - startX;
      if (!dragging && Math.abs(delta) <= 7) return;
      if (!dragging) {
        dragging = true;
        elements.chapterGallery.setPointerCapture(pointerId);
        elements.chapterGallery.classList.add("is-dragging");
        state.suppressClickUntil = Date.now() + 220;
      }
      elements.chapterGallery.scrollLeft = startScroll - delta;
    });
    const endDrag = (event) => {
      if (!pointerPressed || pointerId !== event.pointerId) return;
      if (dragging) state.suppressClickUntil = Date.now() + 220;
      pointerPressed = false;
      dragging = false;
      pointerId = null;
      elements.chapterGallery.classList.remove("is-dragging");
      updateChapterGalleryState();
    };
    elements.chapterGallery.addEventListener("pointerup", endDrag);
    elements.chapterGallery.addEventListener("pointercancel", endDrag);
  }

  function formatVortexIndex(index) {
    return String(index + 1).padStart(2, "0");
  }

  function sizeVortexCenterImage(photo) {
    if (!photo) return;
    const frameWidth = elements.vortexFrame.clientWidth;
    const frameHeight = elements.vortexFrame.clientHeight;
    if (!frameWidth || !frameHeight) return;

    const ratio = photo.width / photo.height || 1;
    const widthShare = ratio < 0.82 ? 0.37 : ratio < 1.12 ? 0.44 : 0.58;
    let width = frameWidth * widthShare;
    let height = width / ratio;
    const maxHeight = frameHeight * 0.8;
    if (height > maxHeight) {
      height = maxHeight;
      width = height * ratio;
    }

    elements.vortexPhotoButton.style.width = `${Math.max(1, width)}px`;
    elements.vortexPhotoButton.style.height = `${Math.max(1, height)}px`;
  }

  function updateVortexDisplay() {
    const total = state.vortexPhotos.length;
    if (!total) return;
    const photo = state.vortexPhotos[state.vortexIndex];
    if (!photo) return;

    const chapter = getChapter(photo.chapter);
    const currentLabel = formatVortexIndex(state.vortexIndex);
    const progress = ((state.vortexIndex + 1) / total) * 100;
    const imageSource = photo.src;

    if (elements.vortexCenterImage.getAttribute("src") !== imageSource) {
      const token = String(performance.now());
      elements.vortexCenterImage.dataset.loadToken = token;
      elements.vortexPhotoButton.classList.add("is-switching");
      elements.vortexCenterImage.onload = () => {
        if (elements.vortexCenterImage.dataset.loadToken === token) {
          elements.vortexPhotoButton.classList.remove("is-switching");
        }
      };
      elements.vortexCenterImage.onerror = () => {
        elements.vortexPhotoButton.classList.remove("is-switching");
      };
    }

    if (elements.vortexCenterImage.getAttribute("src") !== imageSource) {
      elements.vortexCenterImage.src = imageSource;
    }
    elements.vortexCenterImage.alt = `${photo.title}，${getPhotoMood(photo)}`;
    elements.vortexPhotoButton.setAttribute(
      "aria-label",
      `查看第 ${state.vortexIndex + 1} 张照片：${photo.title}`,
    );
    elements.vortexCenterMedia.classList.toggle(
      "is-portrait",
      photo.width / photo.height < 0.95,
    );
    elements.vortexCenterMedia.classList.toggle(
      "is-landscape",
      photo.width / photo.height >= 1.35,
    );
    elements.vortexPhotoNumber.textContent = currentLabel;
    elements.vortexIndexStamp.textContent = `${currentLabel} — ${String(total).padStart(2, "0")}`;
    elements.vortexChapter.textContent = `${chapter?.title || photo.chapterTitle || "年度影像"} / ${String(photo.location || "MEMORY").toUpperCase()}`;
    elements.vortexCounter.textContent = `${currentLabel} / ${String(total).padStart(2, "0")}`;
    elements.vortexQuote.textContent =
      getPhotoMood(photo) || chapter?.subtitle || "";
    elements.vortexProgressLabel.textContent = `${currentLabel} / ${String(total).padStart(2, "0")}`;
    elements.vortexProgressBar.style.width = `${progress}%`;
    sizeVortexCenterImage(photo);

    const preloadIndexes = [
      state.vortexQueue[0],
      state.vortexHistory[state.vortexHistory.length - 2],
    ].filter(Number.isInteger);
    [...new Set(preloadIndexes)].forEach((index) => {
      const neighbor = state.vortexPhotos[index];
      if (!neighbor || index === state.vortexIndex) return;
      const image = new Image();
      image.decoding = "async";
      image.src = neighbor.src;
    });
  }

  function setVortexIndex(index, direction = 1, kick = true) {
    const total = state.vortexPhotos.length;
    if (!total) return;
    state.vortexIndex = ((index % total) + total) % total;
    if (kick) {
      const nudge = reduceMotion ? 0 : direction > 0 ? 0.002 : -0.002;
      state.vortexScroll = (state.vortexScroll + nudge + 1) % 1;
    }
    state.vortexAutoLast = performance.now();
    updateVortexDisplay();
  }

  function buildVortexShuffleQueue(excludedIndex = -1) {
    const queue = state.vortexPhotos
      .map((_, index) => index)
      .filter((index) => index !== excludedIndex);
    for (let index = queue.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [queue[index], queue[swapIndex]] = [queue[swapIndex], queue[index]];
    }
    return queue;
  }

  function resetVortexRandomPlayback(startIndex) {
    const total = state.vortexPhotos.length;
    if (!total) return 0;
    const start = Number.isInteger(startIndex)
      ? ((startIndex % total) + total) % total
      : Math.floor(Math.random() * total);
    state.vortexHistory = [start];
    state.vortexQueue = buildVortexShuffleQueue(start);
    setVortexIndex(start, 1, false);
    return start;
  }

  function advanceVortexRandom(direction = 1, kick = true) {
    const total = state.vortexPhotos.length;
    if (total < 2) return state.vortexIndex;
    if (!state.vortexHistory.length) {
      resetVortexRandomPlayback(state.vortexIndex);
    }
    if (!state.vortexQueue.length) {
      state.vortexQueue = buildVortexShuffleQueue(state.vortexIndex);
    }
    const nextIndex = state.vortexQueue.shift();
    state.vortexHistory.push(nextIndex);
    if (state.vortexHistory.length > 80) {
      state.vortexHistory.splice(0, state.vortexHistory.length - 80);
    }
    setVortexIndex(nextIndex, direction >= 0 ? 1 : -1, kick);
    return nextIndex;
  }

  function retreatVortexHistory(kick = true) {
    if (state.vortexHistory.length <= 1) return state.vortexIndex;
    state.vortexHistory.pop();
    const previousIndex = state.vortexHistory[state.vortexHistory.length - 1];
    setVortexIndex(previousIndex, -1, kick);
    return previousIndex;
  }

  function selectVortexPhoto(index, kick = false) {
    const total = state.vortexPhotos.length;
    if (!total) return 0;
    const nextIndex = ((index % total) + total) % total;
    if (nextIndex === state.vortexIndex) return nextIndex;
    state.vortexQueue = state.vortexQueue.filter(
      (queuedIndex) => queuedIndex !== nextIndex,
    );
    state.vortexHistory.push(nextIndex);
    if (state.vortexHistory.length > 80) {
      state.vortexHistory.splice(0, state.vortexHistory.length - 80);
    }
    setVortexIndex(nextIndex, 1, kick);
    return nextIndex;
  }

  function syncVortexPlaybackUI() {
    const playing = state.vortexPlaying;
    elements.vortexPlayToggle.classList.toggle("is-playing", playing);
    elements.vortexPlayText.textContent = playing ? "暂停" : "播放";
    elements.vortexPlayToggle.setAttribute(
      "aria-label",
      playing ? "暂停自动播放" : "播放自动播放",
    );
  }

  function toggleVortexPlayback(force) {
    state.vortexPlaying =
      typeof force === "boolean" ? force : !state.vortexPlaying;
    state.vortexAutoLast = performance.now();
    syncVortexPlaybackUI();
  }

  function resizeVortexCanvas() {
    const width = elements.vortexFrame.clientWidth;
    const height = elements.vortexFrame.clientHeight;
    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.max(1, Math.round(width * ratio));
    const pixelHeight = Math.max(1, Math.round(height * ratio));
    if (
      elements.vortexCanvas.width !== pixelWidth ||
      elements.vortexCanvas.height !== pixelHeight
    ) {
      elements.vortexCanvas.width = pixelWidth;
      elements.vortexCanvas.height = pixelHeight;
    }
    state.vortexViewportWidth = width;
    state.vortexViewportHeight = height;
    const context = elements.vortexCanvas.getContext("2d");
    if (context) context.setTransform(ratio, 0, 0, ratio, 0, 0);
    sizeVortexCenterImage(state.vortexPhotos[state.vortexIndex]);
    drawVortex();
  }

  function drawVortex() {
    const context = elements.vortexCanvas.getContext("2d");
    const width = state.vortexViewportWidth;
    const height = state.vortexViewportHeight;
    if (!context || !width || !height) return;

    context.clearRect(0, 0, width, height);
    const glow = context.createRadialGradient(
      width * 0.5,
      height * 0.48,
      width * 0.04,
      width * 0.5,
      height * 0.48,
      width * 0.54,
    );
    glow.addColorStop(0, "rgba(255, 255, 255, 0.88)");
    glow.addColorStop(0.58, "rgba(239, 237, 231, 0.24)");
    glow.addColorStop(1, "rgba(202, 198, 190, 0.42)");
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    const all = state.vortexPhotos;
    if (!all.length) return;

    const rows = 6;
    const columns = 16;
    const totalTiles = rows * columns;
    const radius = width * 0.335;
    const cameraDistance = radius * 2.35;
    const shortestSide = Math.min(width, height);
    const baseHeight = Math.max(48, Math.min(104, shortestSide * 0.09));
    const tiles = [];

    for (let tileIndex = 0; tileIndex < totalTiles; tileIndex += 1) {
      const photoIndex = tileIndex % all.length;
      const photo = all[photoIndex];
      const row = Math.floor(tileIndex / columns);
      const column = tileIndex % columns;
      const angle =
        (column / columns) * Math.PI * 2 +
        state.vortexPhase * (0.72 + row * 0.018) +
        row * 0.31;
      const depth = Math.cos(angle) * radius;
      const scale = cameraDistance / Math.max(1, cameraDistance - depth);
      const vertical =
        (row / rows + state.vortexScroll + column * 0.0018) % 1;
      const yOffset = (vertical - 0.5) * height * 0.98;
      const x = width * 0.5 + Math.sin(angle) * radius * scale;
      const y = height * 0.5 + yOffset * (0.84 + scale * 0.16);
      const ratio = photo.width / photo.height || 1;
      const compression = 0.28 + Math.abs(Math.cos(angle)) * 0.72;
      const tileHeight = Math.max(35, Math.min(158, baseHeight * scale));
      const tileWidth = Math.max(
        28,
        Math.min(width * 0.24, tileHeight * ratio) * compression,
      );
      const alpha =
        0.13 +
        ((depth / radius + 1) / 2) *
          (state.vortexPlaying && !reduceMotion ? 0.5 : 0.32);

      tiles.push({
        photoIndex,
        x,
        y,
        width: tileWidth,
        height: tileHeight,
        depth,
        alpha,
        tilt: Math.sin(angle) * 0.055,
        image: state.vortexImages.get(photoIndex),
      });
    }

    tiles.sort((a, b) => a.depth - b.depth);
    state.vortexHitBoxes = [];

    tiles.forEach((tile) => {
      if (
        tile.x < -tile.width ||
        tile.x > width + tile.width ||
        tile.y < -tile.height ||
        tile.y > height + tile.height
      ) {
        return;
      }

      context.save();
      context.globalAlpha = tile.alpha;
      context.translate(tile.x, tile.y);
      context.rotate(tile.tilt);
      context.shadowColor = "rgba(17, 17, 17, 0.2)";
      context.shadowBlur = 12;
      context.shadowOffsetY = 7;
      context.fillStyle = "#f9f7f2";
      context.fillRect(
        -tile.width / 2 - 3,
        -tile.height / 2 - 3,
        tile.width + 6,
        tile.height + 6,
      );
      context.shadowColor = "transparent";

      if (tile.image?.complete && tile.image.naturalWidth) {
        context.drawImage(
          tile.image,
          -tile.width / 2,
          -tile.height / 2,
          tile.width,
          tile.height,
        );
      } else {
        context.fillStyle = "#d7d3cb";
        context.fillRect(
          -tile.width / 2,
          -tile.height / 2,
          tile.width,
          tile.height,
        );
      }
      context.strokeStyle = "rgba(255, 255, 255, 0.72)";
      context.lineWidth = 0.7;
      context.strokeRect(
        -tile.width / 2,
        -tile.height / 2,
        tile.width,
        tile.height,
      );
      context.restore();

      state.vortexHitBoxes.push({
        index: tile.photoIndex,
        x: tile.x - tile.width / 2 - 4,
        y: tile.y - tile.height / 2 - 4,
        width: tile.width + 8,
        height: tile.height + 8,
      });
    });
  }

  function startVortexAnimation() {
    if (state.vortexFrame) return;
    state.vortexLastTime = performance.now();
    const tick = (time) => {
      const elapsed = Math.min(48, time - (state.vortexLastTime || time));
      state.vortexLastTime = time;
      if (state.activeView === "all-photos" && !document.hidden) {
        if (state.vortexPlaying && !reduceMotion) {
          state.vortexPhase += elapsed * 0.00012;
          state.vortexScroll =
            (state.vortexScroll + elapsed * 0.000022) % 1;
          if (
            time - state.vortexAutoLast > 5200 &&
            !elements.photoDialog.open
          ) {
            advanceVortexRandom(1, false);
          }
        }
        drawVortex();
      }
      state.vortexFrame = window.requestAnimationFrame(tick);
    };
    state.vortexFrame = window.requestAnimationFrame(tick);
  }

  function stopVortexAnimation() {
    if (state.vortexFrame) {
      window.cancelAnimationFrame(state.vortexFrame);
      state.vortexFrame = null;
    }
    state.vortexLastTime = 0;
  }

  function getVortexHit(x, y) {
    for (let index = state.vortexHitBoxes.length - 1; index >= 0; index -= 1) {
      const box = state.vortexHitBoxes[index];
      if (
        x >= box.x &&
        x <= box.x + box.width &&
        y >= box.y &&
        y <= box.y + box.height
      ) {
        return box;
      }
    }
    return null;
  }

  function setupVortexInteractions() {
    state.vortexPhotos.forEach((photo, index) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        state.vortexLoaded += 1;
        if (state.activeView === "all-photos") drawVortex();
      };
      image.src = photo.thumb;
      state.vortexImages.set(index, image);
    });

    resetVortexRandomPlayback(0);
    syncVortexPlaybackUI();

    elements.vortexPrev.addEventListener("click", () => {
      retreatVortexHistory();
    });
    elements.vortexNext.addEventListener("click", () => {
      advanceVortexRandom(1);
    });
    elements.vortexPlayToggle.addEventListener("click", () => {
      toggleVortexPlayback();
    });
    elements.vortexPhotoButton.addEventListener("click", () => {
      openPhotoDialog(state.vortexIndex, state.vortexPhotos, {
        source: "vortex",
      });
    });

    let pointerPressed = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let suppressClickUntil = 0;
    let wheelLockedUntil = 0;

    elements.vortexFrame.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        if (
          Math.abs(event.deltaY) < 3 ||
          Date.now() < wheelLockedUntil ||
          Math.abs(event.deltaX) > Math.abs(event.deltaY)
        ) {
          return;
        }
        if (event.deltaY > 0) {
          advanceVortexRandom(1);
        } else {
          retreatVortexHistory();
        }
        wheelLockedUntil = Date.now() + (reduceMotion ? 180 : 420);
      },
      { passive: false },
    );

    elements.vortexFrame.addEventListener("pointerdown", (event) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      pointerPressed = true;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
    });
    elements.vortexFrame.addEventListener("pointerup", (event) => {
      if (!pointerPressed || pointerId !== event.pointerId) return;
      pointerPressed = false;
      pointerId = null;
      const deltaX = event.clientX - startX;
      const deltaY = event.clientY - startY;
      if (Math.abs(deltaX) > 46 && Math.abs(deltaX) > Math.abs(deltaY)) {
        suppressClickUntil = Date.now() + 220;
        if (deltaX < 0) {
          advanceVortexRandom(1);
        } else {
          retreatVortexHistory();
        }
      }
    });
    elements.vortexFrame.addEventListener("pointercancel", () => {
      pointerPressed = false;
      pointerId = null;
    });

    elements.vortexCanvas.addEventListener("click", (event) => {
      if (Date.now() < suppressClickUntil) return;
      const bounds = elements.vortexCanvas.getBoundingClientRect();
      const hit = getVortexHit(
        event.clientX - bounds.left,
        event.clientY - bounds.top,
      );
      if (!hit) return;
      selectVortexPhoto(hit.index, false);
      openPhotoDialog(hit.index, state.vortexPhotos, { source: "vortex" });
    });

    elements.vortexCanvas.addEventListener("pointermove", (event) => {
      const bounds = elements.vortexCanvas.getBoundingClientRect();
      const hit = getVortexHit(
        event.clientX - bounds.left,
        event.clientY - bounds.top,
      );
      elements.vortexCanvas.style.cursor = hit ? "pointer" : "default";
    });

    if ("ResizeObserver" in window) {
      state.vortexResizeObserver = new ResizeObserver(() => {
        window.requestAnimationFrame(resizeVortexCanvas);
      });
      state.vortexResizeObserver.observe(elements.vortexFrame);
    }
    window.addEventListener("resize", () => {
      window.requestAnimationFrame(resizeVortexCanvas);
    });
  }

  function getFlickSequence() {
    const configured = Array.isArray(yearData.flickSequence)
      ? yearData.flickSequence
      : [];
    const fallbackTargets = [
      { x: 0.64, y: 0.29, width: 0.13, height: 0.17 },
      { x: 0.68, y: 0.48, width: 0.12, height: 0.16 },
      { x: 0.66, y: 0.27, width: 0.12, height: 0.17 },
      { x: 0.52, y: 0.56, width: 0.15, height: 0.15 },
      { x: 0.62, y: 0.34, width: 0.12, height: 0.16 },
    ];
    const source = configured.length
      ? configured
      : homePhotoIds.slice(0, 5).map((photo) => ({ photo }));
    const seen = new Set();

    return source
      .map((entry, index) => {
        const config = typeof entry === "string" ? { photo: entry } : entry;
        const photo = getPhoto(config.photo);
        if (!photo || seen.has(photo.id)) return null;
        seen.add(photo.id);
        return {
          photo,
          target: config.target || fallbackTargets[index % fallbackTargets.length],
        };
      })
      .filter(Boolean);
  }

  function ensureZoomReady() {
    if (state.zoomReady) return;
    state.zoomPhotos = getFlickSequence();
    state.zoomReady = true;

    if (state.zoomPhotos.length < 2) {
      elements.zoomSequence.innerHTML =
        '<li class="zoom-sequence__empty">照片数量不足</li>';
      elements.zoomPlayToggle.disabled = true;
      elements.zoomReplay.disabled = true;
      return;
    }

    const zoomSteps =
      yearData.flickLoop && state.zoomPhotos.length > 2
        ? state.zoomPhotos.length
        : state.zoomPhotos.length - 1;
    elements.zoomScrollTrack.style.setProperty("--zoom-steps", zoomSteps);
    elements.zoomSequence.innerHTML = state.zoomPhotos
      .map(
        ({ photo }, index) => `
          <li class="zoom-sequence__item" data-zoom-item="${index}">
            <button
              type="button"
              data-zoom-index="${index}"
              aria-label="跳到第 ${index + 1} 张：${escapeHtml(photo.title)}"
            >
              <span class="zoom-sequence__thumb">
                <img src="${photo.thumb}" alt="" loading="eager" decoding="async" />
                <span class="zoom-sequence__wash"></span>
              </span>
              <span class="zoom-sequence__number">${String(index + 1).padStart(2, "0")}</span>
            </button>
          </li>
        `,
      )
      .join("");

    state.zoomPhotos.forEach(({ photo }) => {
      const image = new Image();
      image.decoding = "async";
      image.src = photo.src;
    });
    buildZoomLayers();
    prepareZoomCycleTargets();
    renderZoom(0);
  }

  function buildZoomLayers() {
    elements.zoomLayers.innerHTML = "";
    state.zoomLayerElements = state.zoomPhotos.map(({ photo }) => {
      const layer = document.createElement("div");
      layer.className = "zoom-layer";
      layer.dataset.photoId = photo.id;

      const image = document.createElement("img");
      image.src = photo.src;
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      layer.append(image);
      elements.zoomLayers.append(layer);
      return { layer, image };
    });
  }

  function setZoomPhoto(image, photo) {
    if (!photo || image.dataset.photoId === photo.id) return;
    image.dataset.photoId = photo.id;
    image.src = photo.src;
    image.alt = "";
  }

  function getZoomIncomingIndex(outgoingIndex, total = state.zoomPhotos.length) {
    return yearData.flickLoop && total > 2
      ? outgoingIndex === total - 1
        ? 2
        : outgoingIndex + 1
      : outgoingIndex + 1;
  }

  function getZoomEdgeZones(outgoingIndex) {
    const incomingIndex = getZoomIncomingIndex(outgoingIndex);
    const incomingPhoto = state.zoomPhotos[incomingIndex].photo;
    return yearData.flickEdgeZones?.[incomingPhoto.id] || [
      { corner: "top-left", x: 0.065, y: 0.065 },
      { corner: "top-right", x: 0.79, y: 0.065 },
      { corner: "bottom-left", x: 0.065, y: 0.805 },
      { corner: "bottom-right", x: 0.79, y: 0.805 },
    ];
  }

  function prepareZoomCycleTargets(boundaryCorner = "") {
    if (!yearData.flickRandomTargets) return;
    const total = state.zoomPhotos.length;
    const zonesByPhoto = Array.from({ length: total }, (_, index) =>
      getZoomEdgeZones(index),
    );
    let selectedZones = null;

    for (let attempt = 0; attempt < 160 && !selectedZones; attempt += 1) {
      const candidate = [];
      let valid = true;
      for (let index = 0; index < total; index += 1) {
        const previousCorner = candidate[index - 1]?.corner;
        const choices = zonesByPhoto[index].filter(
          (zone) => zone.corner !== previousCorner,
        );
        if (!choices.length) {
          valid = false;
          break;
        }
        candidate.push(choices[Math.floor(Math.random() * choices.length)]);
      }
      if (!valid) continue;
      const loopCorner = yearData.flickLoop && total > 2 ? candidate[2]?.corner : "";
      if (
        yearData.flickLoop &&
        total > 2 &&
        candidate[total - 1].corner === loopCorner
      ) {
        continue;
      }
      if (boundaryCorner && loopCorner === boundaryCorner) continue;
      selectedZones = candidate;
    }

    if (!selectedZones) {
      selectedZones = zonesByPhoto.map((zones) => zones[0]);
    }

    state.zoomRandomTargets.clear();
    const placedTargets = [];
    selectedZones.forEach((zone, index) => {
      let target = null;
      const isTooClose = (candidate) =>
        placedTargets.some(
          (placed) =>
            Math.abs(placed.x - candidate.x) < 0.012 &&
            Math.abs(placed.y - candidate.y) < 0.012,
        );
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const candidate = {
          corner: zone.corner,
          x: zone.x + (Math.random() - 0.5) * 0.016,
          y: zone.y + (Math.random() - 0.5) * 0.014,
          width: 0.145,
          height: 0.13,
        };
        if (!isTooClose(candidate)) {
          target = candidate;
          break;
        }
      }
      if (!target) {
        const fallbackOffsets = [
          [-0.007, -0.006],
          [0.007, -0.006],
          [-0.007, 0.006],
          [0.007, 0.006],
        ];
        target =
          fallbackOffsets
            .map(([offsetX, offsetY]) => ({
              corner: zone.corner,
              x: zone.x + offsetX,
              y: zone.y + offsetY,
              width: 0.145,
              height: 0.13,
            }))
            .find((candidate) => !isTooClose(candidate)) || {
            corner: zone.corner,
            x: zone.x,
            y: zone.y,
            width: 0.145,
            height: 0.13,
          };
      }
      placedTargets.push(target);
      state.zoomRandomTargets.set(`${state.zoomCycle}:${index}`, target);
    });
  }

  function startNewZoomCycle(boundaryCorner = "") {
    const total = state.zoomPhotos.length;
    const previousBoundary =
      boundaryCorner ||
      (yearData.flickLoop && total > 2
        ? state.zoomRandomTargets.get(
            `${state.zoomCycle}:${total - 1}`,
          )?.corner || ""
        : "");
    state.zoomCycle += 1;
    state.zoomLastFrameKey = "";
    prepareZoomCycleTargets(previousBoundary);
  }

  function getZoomTarget(outgoingIndex) {
    const configured = state.zoomPhotos[outgoingIndex].target;
    if (!yearData.flickRandomTargets) return configured;
    return (
      state.zoomRandomTargets.get(`${state.zoomCycle}:${outgoingIndex}`) ||
      configured
    );
  }

  function composeZoomRect(parentRect, target) {
    return {
      x: parentRect.x + parentRect.width * target.x,
      y: parentRect.y + parentRect.height * target.y,
      width: parentRect.width * target.width,
      height: parentRect.height * target.height,
    };
  }

  function positionZoomLayer(layer, rect, zIndex) {
    layer.style.display = "block";
    layer.style.left = `${rect.x * 100}%`;
    layer.style.top = `${rect.y * 100}%`;
    layer.style.width = `${rect.width * 100}%`;
    layer.style.height = `${rect.height * 100}%`;
    layer.style.zIndex = String(zIndex);
  }

  function updateZoomNavigation(activeIndex) {
    const total = state.zoomPhotos.length;
    elements.zoomSequence
      .querySelectorAll("[data-zoom-item]")
      .forEach((item, index) => {
        item.classList.toggle("is-active", index === activeIndex);
        item.classList.toggle("is-complete", index < activeIndex);
      });
    elements.zoomPhotoCounter.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  }

  function renderZoom(progress) {
    ensureZoomReady();
    const total = state.zoomPhotos.length;
    if (total < 2) return;

    const normalized = Math.max(0, Math.min(1, progress));
    const transitions =
      yearData.flickLoop && total > 2 ? total : total - 1;
    const completed = normalized >= 0.99999;
    const scenePosition = normalized * transitions;
    const sceneIndex = completed
      ? transitions - 1
      : Math.min(transitions - 1, Math.floor(scenePosition));
    const rawLocalProgress = completed
      ? 1
      : Math.max(0, Math.min(1, scenePosition - sceneIndex));
    const shrinkSpan = Number(yearData.flickShrinkSpan) || 0.68;
    const linearProgress = Math.max(
      0,
      Math.min(1, rawLocalProgress / shrinkSpan),
    );
    const frameSteps = Math.max(
      3,
      Math.round(Number(yearData.flickFrameSteps) || 4),
    );
    const frameIndex =
      linearProgress >= 1
        ? frameSteps
        : Math.floor(linearProgress * frameSteps);
    const localProgress = frameIndex / frameSteps;
    const outgoing = state.zoomPhotos[sceneIndex];
    const incomingIndex = yearData.flickLoop
      ? sceneIndex === transitions - 1
        ? 2
        : sceneIndex + 1
      : sceneIndex + 1;
    const incoming = state.zoomPhotos[incomingIndex];

    elements.zoomProgressBar.style.width = `${normalized * 100}%`;
    elements.zoomPercent.textContent = `${String(Math.round(normalized * 100)).padStart(3, "0")}%`;

    const frameKey = `${state.zoomCycle}:${sceneIndex}:${frameIndex}`;
    if (state.zoomLastFrameKey === frameKey) return;
    state.zoomLastFrameKey = frameKey;

    if (state.zoomRenderedIndex !== sceneIndex) {
      setZoomPhoto(elements.zoomBase, incoming.photo);
      state.zoomRenderedIndex = sceneIndex;
    }

    const eased = localProgress * localProgress * (3 - 2 * localProgress);
    const target = getZoomTarget(sceneIndex);
    let rect = {
      x: target.x * eased,
      y: target.y * eased,
      width: 1 - (1 - target.width) * eased,
      height: 1 - (1 - target.height) * eased,
    };
    for (let layerIndex = sceneIndex; layerIndex >= 0; layerIndex -= 1) {
      const { layer } = state.zoomLayerElements[layerIndex];
      positionZoomLayer(
        layer,
        rect,
        20 + sceneIndex - layerIndex,
      );
      if (layerIndex > 0) {
        rect = composeZoomRect(rect, getZoomTarget(layerIndex - 1));
      }
    }
    for (
      let layerIndex = sceneIndex + 1;
      layerIndex < state.zoomLayerElements.length;
      layerIndex += 1
    ) {
      state.zoomLayerElements[layerIndex].layer.style.display = "none";
    }

    const focus =
      yearData.flickFocusPoints?.[incoming.photo.id] || { x: 0.5, y: 0.5 };
    const backgroundZoom = Math.max(
      1,
      Number(yearData.flickBackgroundZoom) || 1.32,
    );
    const backgroundScale = 1 + (backgroundZoom - 1) * (1 - eased);
    elements.zoomBase.style.transformOrigin = `${focus.x * 100}% ${focus.y * 100}%`;
    elements.zoomBase.style.transform = `scale(${backgroundScale.toFixed(4)})`;
    elements.zoomBase.style.filter = `brightness(${(0.84 + eased * 0.16).toFixed(3)}) saturate(${(0.86 + eased * 0.14).toFixed(3)})`;

    elements.zoomTransitionCounter.textContent = `TRANSITION ${String(sceneIndex + 1).padStart(2, "0")} / ${String(transitions).padStart(2, "0")}`;

    updateZoomNavigation(sceneIndex);
    const activePhoto = outgoing.photo;
    elements.zoomPhotoLabel.textContent = `${activePhoto.chapterTitle} / ${activePhoto.location}`;
    elements.zoomStage.setAttribute(
      "aria-label",
      incoming
        ? `${activePhoto.chapterTitle}的照片缩小进入${incoming.photo.chapterTitle}的照片，进度 ${Math.round(localProgress * 100)}%`
        : `照片隧道结束：${activePhoto.chapterTitle}`,
    );
  }

  function requestZoomRender() {
    if (state.zoomScrollFrame) return;
    state.zoomScrollFrame = window.requestAnimationFrame(() => {
      state.zoomScrollFrame = null;
      const maxScroll = Math.max(
        0,
        elements.zoomScroll.scrollHeight - elements.zoomScroll.clientHeight,
      );
      renderZoom(maxScroll ? elements.zoomScroll.scrollTop / maxScroll : 0);
    });
  }

  function getZoomProgress() {
    const maxScroll = Math.max(
      0,
      elements.zoomScroll.scrollHeight - elements.zoomScroll.clientHeight,
    );
    return maxScroll ? elements.zoomScroll.scrollTop / maxScroll : 0;
  }

  function updateZoomPlaybackState() {
    const playing = state.zoomAutoPlaying;
    elements.zoomPlayToggle.classList.toggle("is-playing", playing);
    elements.zoomPlayText.textContent = playing ? "暂停" : "播放";
    elements.zoomPlayToggle.setAttribute(
      "aria-label",
      playing ? "暂停自动缩放" : "播放自动缩放",
    );
  }

  function pauseZoomPlayback() {
    state.zoomAutoPlaying = false;
    if (state.zoomAutoFrame) {
      window.cancelAnimationFrame(state.zoomAutoFrame);
      state.zoomAutoFrame = null;
    }
    updateZoomPlaybackState();
  }

  function tickZoomPlayback(now) {
    if (!state.zoomAutoPlaying || state.activeView !== "zoom") {
      pauseZoomPlayback();
      return;
    }
    const elapsed = state.zoomAutoLast
      ? Math.min(64, Math.max(0, now - state.zoomAutoLast))
      : 0;
    state.zoomAutoLast = now;
    const maxScroll = Math.max(
      0,
      elements.zoomScroll.scrollHeight - elements.zoomScroll.clientHeight,
    );
    const transitions =
      yearData.flickLoop && state.zoomPhotos.length > 2
        ? state.zoomPhotos.length
        : Math.max(1, state.zoomPhotos.length - 1);
    const playbackDuration = reduceMotion ? 1 : transitions * 1450;
    const nextTop = Math.min(
      maxScroll,
      elements.zoomScroll.scrollTop +
        (elapsed / playbackDuration) * maxScroll,
    );
    elements.zoomScroll.scrollTop = nextTop;

    if (maxScroll > 0 && nextTop >= maxScroll - 0.5) {
      if (yearData.flickLoop && state.zoomPhotos.length > 2) {
        startNewZoomCycle();
        const loopStart = (2 / transitions) * maxScroll;
        elements.zoomScroll.scrollTop = loopStart;
        renderZoom(loopStart / maxScroll);
        state.zoomAutoLast = now;
        state.zoomAutoFrame =
          window.requestAnimationFrame(tickZoomPlayback);
        return;
      }
      elements.zoomScroll.scrollTop = maxScroll;
      renderZoom(1);
      pauseZoomPlayback();
      return;
    }
    state.zoomAutoFrame = window.requestAnimationFrame(tickZoomPlayback);
  }

  function playZoomPlayback() {
    ensureZoomReady();
    if (reduceMotion || state.zoomPhotos.length < 2) {
      pauseZoomPlayback();
      return;
    }
    if (getZoomProgress() >= 0.9999) {
      const maxScroll = Math.max(
        0,
        elements.zoomScroll.scrollHeight - elements.zoomScroll.clientHeight,
      );
      const restartTop =
        yearData.flickLoop && state.zoomPhotos.length > 2
          ? (2 / state.zoomPhotos.length) * maxScroll
          : 0;
      startNewZoomCycle();
      elements.zoomScroll.scrollTop = restartTop;
      renderZoom(maxScroll ? restartTop / maxScroll : 0);
    }
    pauseZoomPlayback();
    state.zoomAutoPlaying = true;
    state.zoomAutoLast = 0;
    updateZoomPlaybackState();
    state.zoomAutoFrame = window.requestAnimationFrame(tickZoomPlayback);
  }

  function setupZoomInteractions() {
    ensureZoomReady();
    elements.zoomScroll.addEventListener("scroll", requestZoomRender, {
      passive: true,
    });
    elements.zoomScroll.addEventListener("wheel", pauseZoomPlayback, {
      passive: true,
    });
    elements.zoomScroll.addEventListener(
      "touchstart",
      () => pauseZoomPlayback(),
      { passive: true },
    );
    elements.zoomScroll.addEventListener("pointerdown", (event) => {
      if (!event.target.closest("button")) pauseZoomPlayback();
    });
    elements.zoomPlayToggle.addEventListener("click", () => {
      if (state.zoomAutoPlaying) {
        pauseZoomPlayback();
      } else {
        playZoomPlayback();
      }
    });
    elements.zoomReplay.addEventListener("click", () => {
      pauseZoomPlayback();
      startNewZoomCycle();
      elements.zoomScroll.scrollTop = 0;
      renderZoom(0);
      window.requestAnimationFrame(playZoomPlayback);
    });
    elements.zoomSequence.addEventListener("click", (event) => {
      const button = event.target.closest("[data-zoom-index]");
      if (!button) return;
      pauseZoomPlayback();
      const total = state.zoomPhotos.length;
      const index = Number(button.dataset.zoomIndex);
      const progress =
        total > 1 ? Math.max(0, Math.min(total - 1, index)) / (total - 1) : 0;
      const maxScroll = Math.max(
        0,
        elements.zoomScroll.scrollHeight - elements.zoomScroll.clientHeight,
      );
      elements.zoomScroll.scrollTo({
        top: maxScroll * progress,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });
    window.addEventListener("resize", requestZoomRender);
  }

  function openZoom(updateHistory = true) {
    ensureZoomReady();
    pauseZoomPlayback();
    window.clearTimeout(state.zoomStartTimer);
    stopChapterTransition();
    closeSubMenus();
    closePhotoDialog();
    setView("zoom");
    document.title = "无限缩放 / 2026 青春存档";
    if (updateHistory) pushRoute({ view: "zoom" }, "#zoom");
    elements.zoomScroll.scrollTop = 0;
    state.zoomRenderedIndex = -1;
    startNewZoomCycle();
    window.requestAnimationFrame(() => {
      renderZoom(0);
      if (!reduceMotion) {
        state.zoomStartTimer = window.setTimeout(() => {
          if (state.activeView === "zoom") playZoomPlayback();
        }, 480);
      }
    });
  }

  function openChapter(slug, updateHistory = true) {
    const chapter = getChapter(slug);
    if (!chapter) return;
    closeSubMenus();
    const chapterPhotos = photos.filter((photo) => photo.chapter === slug);

    state.currentPhotoIndex = 0;
    state.activeChapter = chapter;
    state.chapterPhotos = chapterPhotos;
    state.suppressClickUntil = 0;
    state.chapterWheelLockedUntil = 0;
    elements.chapterIndex.textContent = `CHAPTER ${String(chapter.index).padStart(2, "0")} / ${String(chapters.length).padStart(2, "0")}`;
    elements.chapterKicker.textContent = chapter.reserved
      ? "RESERVED CHAPTER"
      : "MEMORY CHAPTER";
    elements.chapterTitle.textContent = chapter.title;
    elements.chapterDescription.textContent = chapter.subtitle;
    elements.chapterCount.textContent = `${String(chapter.count).padStart(2, "0")} FRAMES`;
    renderChapterGallery();
    setView("chapter");
    window.requestAnimationFrame(sizeChapterGalleryCards);
    document.title = `${chapter.title} / 2026 青春存档`;
    if (updateHistory) pushRoute({ view: "chapter", slug }, `#chapter/${slug}`);
    elements.chapterTitle.setAttribute("tabindex", "-1");
    window.setTimeout(
      () => elements.chapterTitle.focus({ preventScroll: true }),
      reduceMotion ? 0 : 500,
    );
  }

  function stopChapterTransition() {
    state.chapterWheelLockedUntil = 0;
    state.suppressClickUntil = 0;
    elements.chapterGallery.classList.remove("is-dragging");
  }

  function openDirectory(updateHistory = true) {
    stopChapterTransition();
    closeSubMenus();
    closePhotoDialog();
    setView("directory");
    document.title = "年度目录 / 2026 青春存档";
    if (updateHistory) pushRoute({ view: "directory" }, "#directory");
    requestAnimationFrame(updateRailProgress);
  }

  function openAllPhotos(updateHistory = true) {
    stopChapterTransition();
    closeSubMenus();
    closePhotoDialog();
    if (state.activeView !== "all-photos") {
      if (state.vortexPlaying) {
        state.vortexPhase = 0;
        state.vortexScroll = 0;
      }
      resetVortexRandomPlayback();
    }
    setView("all-photos");
    document.title = "全部影像 / 2026 青春存档";
    if (updateHistory) pushRoute({ view: "all-photos" }, "#all-photos");
    window.requestAnimationFrame(() => {
      resizeVortexCanvas();
      setVortexIndex(state.vortexIndex, 1, false);
    });
  }

  function goHome(updateHistory = true) {
    stopChapterTransition();
    closeSubMenus();
    const shouldStartHomeIntro =
      state.activeView !== "home" || !state.homeIntroActive;
    closePhotoDialog();
    setView("home");
    document.title = "my2026 in picture";
    if (updateHistory) pushRoute({ view: "home" }, "#home");
    if (shouldStartHomeIntro) playHomeIntro();
  }

  function setView(viewName) {
    if (viewName !== "home" && state.activeView === "home") stopHomeIntro();
    if (state.activeView === "zoom" && viewName !== "zoom") {
      pauseZoomPlayback();
      window.clearTimeout(state.zoomStartTimer);
      state.zoomStartTimer = null;
    }
    if (viewName === "all-photos") {
      startVortexAnimation();
    } else {
      stopVortexAnimation();
    }
    state.activeView = viewName;
    const map = {
      home: elements.homeView,
      directory: elements.directoryView,
      zoom: elements.zoomView,
      "all-photos": elements.allPhotosView,
      chapter: elements.chapterView,
    };

    Object.entries(map).forEach(([name, view]) => {
      const active = name === viewName;
      view.classList.toggle("is-active", active);
      view.classList.toggle("is-leaving", !active);
      view.setAttribute("aria-hidden", String(!active));
      view.inert = !active;
    });
    document.body.dataset.view = viewName;
  }

  function openPhotoDialog(index, photoList = state.chapterPhotos, options = {}) {
    const sourcePhotos = Array.isArray(photoList) ? photoList : [];
    if (!sourcePhotos.length) return;
    state.dialogPhotos = sourcePhotos;
    state.dialogSource = options.source || "chapter";
    state.currentPhotoIndex =
      (index + state.dialogPhotos.length) % state.dialogPhotos.length;
    if (state.dialogSource === "vortex" && !elements.photoDialog.open) {
      state.vortexWasPlayingBeforeDialog = state.vortexPlaying;
      if (state.vortexPlaying) toggleVortexPlayback(false);
    }
    updatePhotoDialog();
    if (!elements.photoDialog.open) {
      elements.photoDialog.showModal();
      document.body.classList.add("dialog-open");
    }
  }

  function updatePhotoDialog() {
    const photo = state.dialogPhotos[state.currentPhotoIndex];
    if (!photo) return;
    const chapter = getChapter(photo.chapter);
    const mood = getPhotoMood(photo);
    elements.dialogImage.src = photo.src;
    elements.dialogImage.alt = `${photo.title}，${mood}`;
    elements.photoIndex.textContent = `${String(state.currentPhotoIndex + 1).padStart(2, "0")} / ${String(state.dialogPhotos.length).padStart(2, "0")}`;
    elements.photoTitle.textContent = photo.title;
    elements.photoCaption.textContent = mood;
    elements.photoChapter.textContent = chapter?.title || "2026";
    elements.photoLocation.textContent = photo.location || "MEMORY";
  }

  function closePhotoDialog() {
    if (elements.photoDialog.open) elements.photoDialog.close();
    document.body.classList.remove("dialog-open");
  }

  function navigatePhoto(direction) {
    if (!state.dialogPhotos.length) return;
    if (state.dialogSource === "vortex") {
      const nextIndex =
        direction > 0
          ? advanceVortexRandom(1, false)
          : retreatVortexHistory(false);
      state.currentPhotoIndex = nextIndex;
      updatePhotoDialog();
      return;
    }
    state.currentPhotoIndex =
      (state.currentPhotoIndex + direction + state.dialogPhotos.length) %
      state.dialogPhotos.length;
    updatePhotoDialog();
  }

  function setupHistory() {
    const applyRoute = () => {
      const hash = window.location.hash;
      if (hash === "#directory") {
        openDirectory(false);
        return;
      }
      if (hash === "#zoom") {
        openZoom(false);
        return;
      }
      if (hash === "#all-photos") {
        openAllPhotos(false);
        return;
      }
      if (hash.startsWith("#chapter/")) {
        const slug = decodeURIComponent(hash.slice("#chapter/".length));
        openChapter(slug, false);
        return;
      }
      goHome(false);
    };

    window.addEventListener("popstate", applyRoute);
    window.addEventListener("hashchange", applyRoute);
    applyRoute();
  }

  function pushRoute(routeState, hash) {
    try {
      window.history.pushState(routeState, "", hash);
    } catch {
      window.location.hash = hash.slice(1);
    }
  }

  function setSubMenuState(toggle, isOpen) {
    const panel = document.getElementById(toggle.getAttribute("aria-controls"));
    toggle.setAttribute("aria-expanded", String(isOpen));
    toggle.closest(".sub-menu")?.classList.toggle("is-open", isOpen);
    if (panel) panel.hidden = !isOpen;
  }

  function closeSubMenus(exceptToggle = null) {
    document.querySelectorAll("[data-sub-menu-toggle]").forEach((toggle) => {
      if (toggle !== exceptToggle) setSubMenuState(toggle, false);
    });
  }

  function createBgmControls() {
    const navigationGroups = document.querySelectorAll(
      ".home-nav, .sub-menu-links, .sub-menu-panel",
    );
    navigationGroups.forEach((navigation) => {
      if (navigation.querySelector("[data-bgm-toggle]")) return;

      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "bgm-toggle is-on";
      toggle.dataset.bgmToggle = "";
      toggle.setAttribute("aria-pressed", "true");
      toggle.setAttribute("aria-label", "关闭背景音乐");

      const icon = document.createElement("span");
      icon.className = "bgm-toggle__icon";
      icon.setAttribute("aria-hidden", "true");
      for (let index = 0; index < 3; index += 1) {
        icon.append(document.createElement("span"));
      }

      const label = document.createElement("span");
      label.className = "bgm-toggle__label";
      label.textContent = "BGM 开";
      toggle.append(icon, label);

      const annualButton = [...navigation.children].find(
        (child) =>
          child.tagName === "BUTTON" &&
          child.textContent.trim() === "年度封面",
      );
      navigation.insertBefore(toggle, annualButton || navigation.firstChild);
      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        setBgmEnabled(!state.bgmEnabled);
      });
      elements.bgmToggles.push(toggle);
    });
  }

  function syncBgmControls() {
    const enabled = state.bgmEnabled;
    elements.bgmToggles.forEach((toggle) => {
      toggle.classList.toggle("is-on", enabled);
      toggle.classList.toggle("is-off", !enabled);
      toggle.setAttribute("aria-pressed", String(enabled));
      toggle.setAttribute(
        "aria-label",
        enabled ? "关闭背景音乐" : "开启背景音乐",
      );
      const label = toggle.querySelector(".bgm-toggle__label");
      if (label) label.textContent = enabled ? "BGM 开" : "BGM 关";
    });
    if (elements.bgmAudio) {
      elements.bgmAudio.dataset.state = enabled ? "on" : "off";
    }
  }

  async function tryStartBgm() {
    const audio = elements.bgmAudio;
    if (!audio || !state.bgmEnabled || !audio.paused) return;
    try {
      await audio.play();
      audio.dataset.playback = "playing";
    } catch {
      audio.dataset.playback = "blocked";
    }
  }

  function setBgmEnabled(enabled) {
    state.bgmEnabled = Boolean(enabled);
    if (elements.bgmAudio) {
      if (state.bgmEnabled) {
        tryStartBgm();
      } else {
        elements.bgmAudio.pause();
        elements.bgmAudio.dataset.playback = "paused";
      }
    }
    syncBgmControls();
  }

  function setupBgmControls() {
    createBgmControls();
    if (elements.bgmAudio) {
      elements.bgmAudio.volume = 0.72;
      elements.bgmAudio.loop = true;
    }
    syncBgmControls();

    const unlock = () => {
      if (state.bgmEnabled) tryStartBgm();
    };
    document.addEventListener("pointerdown", unlock, {
      capture: true,
      passive: true,
    });
    document.addEventListener("keydown", unlock, { capture: true });

    // Try immediately after load. Browsers that allow audible autoplay start
    // now; stricter browsers reject this attempt and use the unlock handlers.
    window.requestAnimationFrame(() => {
      if (state.bgmEnabled) tryStartBgm();
    });
    elements.bgmAudio?.addEventListener(
      "canplay",
      () => {
        if (state.bgmEnabled && elements.bgmAudio.paused) tryStartBgm();
      },
      { once: true },
    );
  }

  function setupGlobalEvents() {
    elements.startButton.addEventListener("click", (event) => {
      event.stopPropagation();
      openDirectory(true);
    });
    document.querySelectorAll("[data-open-directory]").forEach((button) => {
      button.addEventListener("click", () => openDirectory(true));
    });
    document.querySelectorAll("[data-open-all-photos]").forEach((button) => {
      button.addEventListener("click", () => openAllPhotos(true));
    });
    document.querySelectorAll("[data-open-zoom]").forEach((button) => {
      button.addEventListener("click", () => openZoom(true));
    });
    document.querySelectorAll("[data-go-home]").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        goHome(true);
      });
    });
    document.querySelectorAll("[data-back-directory]").forEach((button) => {
      button.addEventListener("click", () => openDirectory(true));
    });
    document.querySelectorAll("[data-sub-menu-toggle]").forEach((toggle) => {
      toggle.addEventListener("click", (event) => {
        event.stopPropagation();
        const shouldOpen =
          toggle.getAttribute("aria-expanded") !== "true";
        closeSubMenus(toggle);
        setSubMenuState(toggle, shouldOpen);
      });
    });
    document.addEventListener("click", (event) => {
      if (!event.target.closest(".sub-menu")) closeSubMenus();
    });

    elements.dialogClose.addEventListener("click", closePhotoDialog);
    elements.photoPrev.addEventListener("click", () => navigatePhoto(-1));
    elements.photoNext.addEventListener("click", () => navigatePhoto(1));
    elements.photoDialog.addEventListener("click", (event) => {
      if (event.target === elements.photoDialog) closePhotoDialog();
    });
    elements.photoDialog.addEventListener("close", () => {
      document.body.classList.remove("dialog-open");
      if (state.dialogSource === "vortex") {
        if (state.activeView === "all-photos") {
          setVortexIndex(state.currentPhotoIndex, 1, false);
        }
        if (state.vortexWasPlayingBeforeDialog) toggleVortexPlayback(true);
      }
      if (
        state.dialogSource === "chapter" &&
        state.activeView === "chapter" &&
        state.chapterPhotos.length
      ) {
        scrollChapterGalleryTo(state.currentPhotoIndex);
      }
    });

    window.addEventListener("keydown", (event) => {
      if (elements.photoDialog.open) {
        if (event.key === "ArrowLeft") navigatePhoto(-1);
        if (event.key === "ArrowRight") navigatePhoto(1);
        return;
      }

      const openSubMenu = document.querySelector(
        '[data-sub-menu-toggle][aria-expanded="true"]',
      );
      if (openSubMenu && event.key === "Escape") {
        event.preventDefault();
        setSubMenuState(openSubMenu, false);
        openSubMenu.focus();
        return;
      }

      if (state.activeView === "directory") {
        if (event.key === "ArrowLeft") elements.railPrev.click();
        if (event.key === "ArrowRight") elements.railNext.click();
        if (event.key === "Escape") goHome(true);
      }

      if (state.activeView === "chapter") {
        if (event.key === "ArrowLeft") scrollChapterGalleryBy(-1);
        if (event.key === "ArrowRight") scrollChapterGalleryBy(1);
        if (event.key === "Escape") openDirectory(true);
      }

      if (state.activeView === "all-photos") {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          retreatVortexHistory();
        }
        if (event.key === "ArrowRight") {
          event.preventDefault();
          advanceVortexRandom(1);
        }
        if (event.key === " " && !event.target.closest("button")) {
          event.preventDefault();
          toggleVortexPlayback();
        }
        if (event.key === "Escape") goHome(true);
      }

      if (state.activeView === "zoom" && event.key === "Escape") {
        goHome(true);
      }
    });

    let touchStartX = null;
    elements.photoDialog.addEventListener(
      "touchstart",
      (event) => {
        touchStartX = event.changedTouches[0]?.clientX ?? null;
      },
      { passive: true },
    );
    elements.photoDialog.addEventListener(
      "touchend",
      (event) => {
        if (touchStartX === null) return;
        const delta =
          touchStartX - (event.changedTouches[0]?.clientX ?? touchStartX);
        touchStartX = null;
        if (Math.abs(delta) > 55) navigatePhoto(delta > 0 ? 1 : -1);
      },
      { passive: true },
    );
  }

  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2200);
  }

  function escapeHtml(value = "") {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  createHomeCollage();
  renderDirectory();
  ensureZoomReady();
  setupRailInteractions();
  setupChapterInteractions();
  setupZoomInteractions();
  setupVortexInteractions();
  setupBgmControls();
  setupGlobalEvents();
  setupHistory();
})();
