import { Suspense, useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ScrollControls, Scroll, Html, useGLTF, Float, useScroll, useFBX, useAnimations, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

// 0. CUSTOM HOOK UNTUK MENDETEKSI UKURAN LAYAR (RESPONSIF)
function useWindowSize() {
  const [windowSize, setWindowSize] = useState({
    width: undefined,
    height: undefined,
    isMobile: false,
    isTablet: false,
  });

  useEffect(() => {
    function handleResize() {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
        isMobile: window.innerWidth <= 768,
        isTablet: window.innerWidth > 768 && window.innerWidth <= 1024,
      });
    }
    window.addEventListener("resize", handleResize);
    handleResize(); 
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return windowSize;
}

// 1. KOMPONEN PENYADAP SCROLL
function ScrollManager({ onReady }) {
  const scroll = useScroll();
  useEffect(() => {
    onReady(scroll.el);
  }, [scroll, onReady]);
  return null;
}

// 2. EFEK PARALLAX KAMERA 
function CameraRig() {
  const { isMobile } = useWindowSize();
  useFrame((state) => {
    let mouseX = 0; let mouseY = 0;
    if (state.pointer) { mouseX = state.pointer.x; mouseY = state.pointer.y; } 
    else if (state.mouse) { mouseX = state.mouse.x; mouseY = state.mouse.y; }
    
    const parallaxFactor = isMobile ? 0.02 : 0.05;
    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, mouseX * 0.5, parallaxFactor);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, mouseY * 0.5, parallaxFactor);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

// 3. KOMPONEN AVATAR DINAMIS
function AvatarSaya() {
  const avatarGroup = useRef();
  const scroll = useScroll();
  const { isMobile, isTablet } = useWindowSize();
  
  const avatar = useFBX('/Ch09_nonPBR.fbx'); 
  const walkAnim = useFBX('/Happy Walk.fbx'); 
  const typeAnim = useFBX('/Typing.fbx');

  useMemo(() => {
    avatar.traverse((child) => {
      if (child.isBone) child.name = child.name.replace(/mixamorig\d*:?/gi, '');
      if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
    });
  }, [avatar]);

  const animations = useMemo(() => {
    if (!walkAnim || !typeAnim) return [];
    const walkClone = walkAnim.animations[0].clone();
    const typeClone = typeAnim.animations[0].clone();
    walkClone.name = 'HappyWalk'; typeClone.name = 'Typing';
    const anims = [walkClone, typeClone];
    anims.forEach(clip => {
      clip.tracks.forEach(track => {
        const parts = track.name.split('.');
        const cleanBoneName = parts[0].replace(/mixamorig\d*:?/gi, '');
        track.name = `${cleanBoneName}.${parts[1]}`;
      });
    });
    return anims;
  }, [walkAnim, typeAnim]);

  const { actions } = useAnimations(animations, avatarGroup);
  const currentAnim = useRef('HappyWalk'); 

  useEffect(() => { if (actions && actions['HappyWalk']) actions['HappyWalk'].reset().play(); }, [actions]);

  useFrame((state) => {
    const offset = scroll.offset; 
    let targetAvatarY = -15; 
    let targetAvatarScale = 0; 
    let targetAnim = 'HappyWalk'; 

    const baseScale = isMobile ? 0.015 : isTablet ? 0.020 : 0.024;
    const baseY = isMobile ? -2.2 : -2.8;

    if (offset > 0.15 && offset < 0.6) { targetAvatarY = baseY; targetAvatarScale = baseScale; targetAnim = 'HappyWalk'; } 
    else if (offset > 0.8) { targetAvatarY = baseY; targetAvatarScale = baseScale; targetAnim = 'Typing'; }

    if (currentAnim.current !== targetAnim && actions[targetAnim] && actions[currentAnim.current]) {
      actions[currentAnim.current].fadeOut(0.5); 
      actions[targetAnim].reset().fadeIn(0.5).play(); 
      currentAnim.current = targetAnim;
    }
    avatarGroup.current.position.y = THREE.MathUtils.lerp(avatarGroup.current.position.y, targetAvatarY, 0.1);
    avatarGroup.current.scale.setScalar(THREE.MathUtils.lerp(avatarGroup.current.scale.x, targetAvatarScale, 0.1));
    avatarGroup.current.rotation.y = -0.4 + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
  });

  const posX = isMobile ? 0 : isTablet ? 0.8 : 1.2;

  return (
    <group ref={avatarGroup} position={[posX, -15, 0]}>
       <Float speed={1} floatIntensity={0.05}><primitive object={avatar} /></Float>
       <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={15} blur={2} far={4} color="#000000" />
    </group>
  );
}

// 4. KOMPONEN MEJA PC
function Scene3D() {
  const pc = useGLTF('/desktop.glb'); 
  const pcGroup = useRef();
  const scroll = useScroll();
  const { isMobile, isTablet } = useWindowSize();

  useMemo(() => {
    pc.scene.traverse((child) => { if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; } });
  }, [pc]);

  useFrame((state) => {
    const offset = scroll.offset;
    let targetPcY = 5; 
    let targetPcScale = 0; 
    
    const baseScale = isMobile ? 0.8 : isTablet ? 1.0 : 1.2;
    const baseY = isMobile ? -1.0 : -1.5;

    if (offset < 0.1) { targetPcY = baseY; targetPcScale = baseScale; }
    pcGroup.current.position.y = THREE.MathUtils.lerp(pcGroup.current.position.y, targetPcY, 0.1);
    pcGroup.current.scale.setScalar(THREE.MathUtils.lerp(pcGroup.current.scale.x, targetPcScale, 0.1));
    pcGroup.current.rotation.y = -1.57 + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
  });

  const posX = isMobile ? 0 : isTablet ? 0.8 : 1.2;

  return (
    <group ref={pcGroup} position={[posX, -1.5, 0]}>
       <Float speed={1.5} floatIntensity={0.1}><primitive object={pc.scene} /></Float>
       <ContactShadows position={[0, -0.5, 0]} opacity={0.5} scale={20} blur={2.5} far={4} color="#000000" />
    </group>
  );
}

// 5. DATA TEKS CV
const textData = {
  id: {
    nav: ["BERANDA", "TENTANG", "KEAHLIAN", "PROYEK", "KONTAK"],
    subtitle: "WEBSITE & RPA DEVELOPER",
    aboutTitle: "Tentang Saya",
    aboutDesc: "Lulusan S1 Teknik Informatika dari Universitas Muhammadiyah Cirebon. Memiliki minat kuat serta pengalaman dalam mengembangkan aplikasi web dan merancang solusi Robotic Process Automation (RPA) menggunakan Python Selenium untuk efisiensi proses bisnis.",
    expTitle: "Pengalaman Kerja",
    exp1Role: "RPA Developer Intern - PT GS Battery (2025)",
    exp1Desc: "Mengembangkan skrip otomasi menggunakan Python Selenium untuk memproses data pesanan gudang, mengurangi pekerjaan manual hingga ~70%.",
    exp2Role: "Website Developer - PT Buana Sinergi Integrasi (2024)",
    exp2Desc: "Mengembangkan sistem manajemen inventaris berbasis web untuk memantau stok dan mencatat barang masuk/keluar.",
    skillsTitle: "Organisasi & Keahlian",
    orgTitle: "Pengalaman Organisasi",
    org1Role: "Ketua HIMASANTIKA (2022-2023)",
    org1Desc: "Memimpin himpunan mahasiswa Informatika dan mengoordinasikan kegiatan akademik serta non-akademik.",
    org2Role: "Kepala Divisi OSIS & MPK (2019-2020)",
    org2Desc: "Membantu penyelenggaraan program sekolah dan kegiatan siswa.",
    techTitle: "Keahlian Teknis",
    skillsList: ["Python", "PHP", "JavaScript", "HTML/CSS", "Laravel", "Python Selenium", "RPA", "MySQL/SQL", "Git/GitHub", "Postman", "VS Code"],
    projTitle1: "Terpilih",
    projTitle2: "Proyek",
    proj1Desc: "Sistem Koperasi Petani Mangga. Manajemen berbasis Web & Mobile menggunakan PHP, MySQL, dan Flutter.",
    proj2Desc: "Python Selenium RPA. Otomatisasi untuk membaca dan memproses data pesanan gudang secara instan.",
    proj3Desc: "Aplikasi web untuk pemantauan inventaris dan pembuatan laporan pencatatan stok barang.",
    contactTitle: "Mari Bekerja Sama!",
    contactDesc: "Tertarik untuk berkolaborasi dalam proyek Web Development atau merancang efisiensi sistem melalui otomatisasi RPA? Jangan ragu untuk menghubungi saya.",
    btnEmail: "Email Saya",
    btnGithub: "GitHub"
  },
  en: {
    nav: ["HOME", "ABOUT", "SKILLS", "PROJECTS", "CONTACT"],
    subtitle: "WEBSITE & RPA DEVELOPER",
    aboutTitle: "About Me",
    aboutDesc: "Informatics Engineering graduate from Universitas Muhammadiyah Cirebon. Passionate about web development and building Robotic Process Automation (RPA) solutions using Python Selenium to streamline business processes.",
    expTitle: "Work Experience",
    exp1Role: "RPA Developer Intern - PT GS Battery (2025)",
    exp1Desc: "Developed automation scripts using Python Selenium to automate warehouse order processes, reducing manual work by ~70%.",
    exp2Role: "Website Developer - PT Buana Sinergi Integrasi (2024)",
    exp2Desc: "Developed a web-based inventory management system to monitor stock and record incoming/outgoing goods.",
    skillsTitle: "Organizations & Skills",
    orgTitle: "Organizational Experience",
    org1Role: "Chairperson of HIMASANTIKA (2022-2023)",
    org1Desc: "Led the Informatics student organization and coordinated academic and non-academic activities.",
    org2Role: "Head of Division OSIS & MPK (2019-2020)",
    org2Desc: "Assisted in organizing school programs and student activities.",
    techTitle: "Technical Skills",
    skillsList: ["Python", "PHP", "JavaScript", "HTML/CSS", "Laravel", "Python Selenium", "RPA", "MySQL/SQL", "Git/GitHub", "Postman", "VS Code"],
    projTitle1: "Selected",
    projTitle2: "Projects",
    proj1Desc: "Mango Farmers Savings and Loan System. Web & mobile cooperative management system using PHP, MySQL, and Flutter.",
    proj2Desc: "Python Selenium RPA. Automation script to process warehouse order data instantly and accurately.",
    proj3Desc: "Web application for monitoring inventory and generating comprehensive stock reports.",
    contactTitle: "Let's Work Together!",
    contactDesc: "Interested in collaborating on a Web Development project or streamlining systems through RPA? Feel free to contact me.",
    btnEmail: "Email Me",
    btnGithub: "GitHub"
  }
};

// 6A. TYPEWRITER BERANDA (ANTI STUCK / TIME-BASED rAF)
function TypewriterEffect({ text, speed = 80, delay = 0 }) {
  const textRef = useRef(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let animationFrameId;
    let startTime = null;
    const el = textRef.current;
    if (!el) return;

    el.textContent = "";
    setIsDone(false);

    const type = (timestamp) => {
      if (isCancelled) return;
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      if (elapsed > delay) {
        const charsToShow = Math.floor((elapsed - delay) / speed);
        if (charsToShow <= text.length) {
          el.textContent = text.substring(0, charsToShow);
          animationFrameId = requestAnimationFrame(type);
        } else {
          el.textContent = text;
          setIsDone(true); // Sinyal bahwa ketikan sudah 100% selesai
        }
      } else {
        animationFrameId = requestAnimationFrame(type);
      }
    };

    animationFrameId = requestAnimationFrame(type);

    return () => {
      isCancelled = true;
      cancelAnimationFrame(animationFrameId);
    };
  }, [text, speed, delay]);

  return (
    <>
      <span ref={textRef}></span>
      <span style={{ 
        // Jika isDone = true, animasi kedip dimatikan dan border (kursor) dihilangkan
        animation: isDone ? 'none' : 'blink 1s infinite step-end',
        borderRight: isDone ? 'none' : '4px solid',
        marginLeft: '4px'
      }}></span>
    </>
  );
}

// 6B. KOTAK BIRU BERANDA (Murni CSS, Tidak butuh Timer JS yang bikin lag)
function DelayedBox({ text, delay, isMobile, subtitleSize }) {
  return (
    <div style={{ minHeight: '3.5rem', marginTop: '10px' }}>
      <div style={{ 
        backgroundColor: '#2563eb', color: 'white', padding: isMobile ? '8px 15px' : '10px 20px', 
        display: 'inline-block', width: 'fit-content', transform: 'rotate(-2deg)', 
        fontSize: subtitleSize, fontWeight: 'bold', boxShadow: '0px 4px 10px rgba(37, 99, 235, 0.3)',
        opacity: 0, animation: `revealBox 0.1s forwards`, animationDelay: `${delay}ms` 
      }}>
        <TypewriterEffect text={text} speed={60} delay={delay} />
      </div>
    </div>
  );
}

// 6C. SCROLL TYPEWRITER (ANTI STUCK / TIME-BASED rAF)
function ScrollTypewriter({ text, speed = 30, delay = 0 }) {
  const textRef = useRef(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    let animationFrameId;
    let startTime = null;
    const el = textRef.current;
    if (!el) return;

    el.textContent = "";
    setIsDone(false);

    const type = (timestamp) => {
      if (isCancelled) return;
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;

      if (elapsed > delay) {
        const charsToShow = Math.floor((elapsed - delay) / speed);
        if (charsToShow <= text.length) {
          el.textContent = text.substring(0, charsToShow);
          animationFrameId = requestAnimationFrame(type);
        } else {
          el.textContent = text;
          setIsDone(true); // Sinyal bahwa ketikan sudah 100% selesai
        }
      } else {
        animationFrameId = requestAnimationFrame(type);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect(); 
        animationFrameId = requestAnimationFrame(type);
      }
    }, { threshold: 0.1 });

    observer.observe(el);

    return () => {
      isCancelled = true;
      cancelAnimationFrame(animationFrameId);
      if (observer) observer.disconnect();
    };
  }, [text, speed, delay]);

  return (
    <>
      <span ref={textRef}></span>
      <span style={{
        // Jika isDone = true, animasi kedip dimatikan dan border (kursor) dihilangkan
        animation: isDone ? 'none' : 'blink 1s infinite step-end',
        borderRight: isDone ? 'none' : '2px solid',
        marginLeft: '2px'
      }}></span>
    </>
  );
}

// 7. KOMPONEN TEKS HTML RESPONSIVE
function CVContent({ lang, theme }) {
  const t = textData[lang];
  const { isMobile, isTablet } = useWindowSize();

  const h1Size = isMobile ? '2.5rem' : isTablet ? '3.5rem' : '4.5rem';
  const subtitleSize = isMobile ? '1rem' : '1.5rem';
  const sectionPad = isMobile ? '10vw 6vw' : '8vw';
  const headingSize = isMobile ? '2rem' : '2.5rem';
  const cardWidth = isMobile ? '90vw' : '650px';

  return (
    <Scroll html style={{ width: '100%' }}>
      {/* 0. BERANDA */}
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: isMobile ? '6vw' : '8vw' }}>
        <h1 style={{ fontSize: h1Size, margin: 0, color: theme.text, fontWeight: 'bold', textShadow: theme.bg === '#0f172a' ? '0px 4px 15px rgba(0,0,0,0.8)' : 'none', minHeight: isMobile ? '3.5rem' : '5.5rem', zIndex: 10 }}>
          <TypewriterEffect text="Rifky Apriliana Arya Putra" speed={80} delay={500} />
        </h1>
        {/* Kotak biru delay 2600ms = persis saat namamu selesai diketik */}
        <DelayedBox text={t.subtitle} delay={2600} isMobile={isMobile} subtitleSize={subtitleSize} />
      </div>

      {/* 1. TENTANG SAYA */}
      <div style={{ height: '100vh', padding: sectionPad, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ maxWidth: cardWidth, backgroundColor: theme.cardBg, padding: isMobile ? '20px' : '35px', borderRadius: '20px', borderLeft: '5px solid #38bdf8', backdropFilter: 'blur(15px)', transition: 'background-color 0.5s ease', boxShadow: theme.cardBg === 'rgba(255, 255, 255, 0.85)' ? '0 10px 30px rgba(0,0,0,0.08)' : '0 10px 30px rgba(0,0,0,0.5)', zIndex: 10 }}>
          <h2 style={{ fontSize: headingSize, color: theme.text, margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.aboutTitle} speed={50} delay={0} />
          </h2>
          <p style={{ color: theme.subtext, fontSize: isMobile ? '0.95rem' : '1.05rem', lineHeight: '1.6', margin: '0 0 20px 0' }}>
            <ScrollTypewriter text={t.aboutDesc} speed={10} delay={500} />
          </p>
          <h3 style={{ color: '#38bdf8', fontSize: '1.3rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.expTitle} speed={40} delay={1500} />
          </h3>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: isMobile ? '1rem' : '1.1rem' }}>
            <ScrollTypewriter text={t.exp1Role} speed={25} delay={2000} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.exp1Desc} speed={10} delay={2800} />
          </p>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: isMobile ? '1rem' : '1.1rem' }}>
            <ScrollTypewriter text={t.exp2Role} speed={25} delay={4500} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
            <ScrollTypewriter text={t.exp2Desc} speed={10} delay={5300} />
          </p>
        </div>
      </div>

      {/* 2. KEAHLIAN & ORGANISASI */}
      <div style={{ height: '100vh', padding: sectionPad, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ maxWidth: cardWidth, backgroundColor: theme.cardBg, padding: isMobile ? '20px' : '35px', borderRadius: '20px', borderLeft: '5px solid #10b981', backdropFilter: 'blur(15px)', transition: 'background-color 0.5s ease', boxShadow: theme.cardBg === 'rgba(255, 255, 255, 0.85)' ? '0 10px 30px rgba(0,0,0,0.08)' : '0 10px 30px rgba(0,0,0,0.5)', zIndex: 10 }}>
          <h2 style={{ fontSize: headingSize, color: theme.text, margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.skillsTitle} speed={50} delay={0} />
          </h2>
          <h3 style={{ color: '#10b981', fontSize: '1.2rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.orgTitle} speed={40} delay={500} />
          </h3>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: isMobile ? '1rem' : '1.05rem' }}>
            <ScrollTypewriter text={t.org1Role} speed={25} delay={1000} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.org1Desc} speed={10} delay={1500} />
          </p>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: isMobile ? '1rem' : '1.05rem' }}>
            <ScrollTypewriter text={t.org2Role} speed={25} delay={2500} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: '0 0 20px 0' }}>
            <ScrollTypewriter text={t.org2Desc} speed={10} delay={3000} />
          </p>
          <h3 style={{ color: '#10b981', fontSize: '1.2rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.techTitle} speed={40} delay={4000} />
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {t.skillsList.map((skill, idx) => (
              <span key={idx} style={{ backgroundColor: theme.btnBg, color: theme.text, padding: isMobile ? '5px 10px' : '8px 15px', borderRadius: '20px', fontSize: isMobile ? '0.8rem' : '0.9rem', fontWeight: 'bold', border: `1px solid ${theme.bg === '#0f172a' ? '#334155' : '#cbd5e1'}` }}>
                <ScrollTypewriter text={skill} speed={30} delay={4500 + (idx * 200)} />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3. PROYEK */}
      <div style={{ height: 'auto', minHeight: '100vh', padding: sectionPad, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h2 style={{ fontSize: isMobile ? '2.2rem' : '3rem', color: theme.text, marginBottom: '30px', zIndex: 10 }}>
          <ScrollTypewriter text={`${t.projTitle1} ${t.projTitle2}`} speed={50} delay={0} />
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', maxWidth: isMobile ? '100%' : '65vw', zIndex: 10 }}>
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="SITANGGA (2025)" speed={30} delay={800} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj1Desc} speed={10} delay={1300} />
            </p>
          </div>
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="Auto Warehouse (2025)" speed={30} delay={2300} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj2Desc} speed={10} delay={2800} />
            </p>
          </div>
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="Inventory System (2024)" speed={30} delay={3800} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj3Desc} speed={10} delay={4300} />
            </p>
          </div>
        </div>
      </div>

      {/* 4. KONTAK */}
      <div style={{ height: '100vh', padding: sectionPad, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', textAlign: 'left' }}>
        <h2 style={{ fontSize: isMobile ? '2.5rem' : '4rem', color: theme.text, margin: '0 0 20px 0', zIndex: 10 }}>
          <ScrollTypewriter text={t.contactTitle} speed={50} delay={0} />
        </h2>
        <p style={{ color: theme.subtext, fontSize: isMobile ? '1rem' : '1.2rem', maxWidth: '500px', marginBottom: '40px', lineHeight: '1.8', zIndex: 10 }}>
          <ScrollTypewriter text={t.contactDesc} speed={15} delay={800} />
        </p>
        <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap', zIndex: 10 }}>
          <a href="mailto:rifkiapriliana12@gmail.com" style={{ textDecoration: 'none', backgroundColor: '#f43f5e', color: 'white', padding: isMobile ? '10px 20px' : '12px 30px', borderRadius: '30px', fontSize: isMobile ? '1rem' : '1.1rem', fontWeight: 'bold', boxShadow: '0 4px 15px rgba(244, 63, 94, 0.4)' }}>
            {t.btnEmail}
          </a>
          <a href="https://github.com/rifkyapriliana12" target="_blank" rel="noreferrer" style={{ textDecoration: 'none', backgroundColor: theme.btnBg, color: theme.text, padding: isMobile ? '10px 20px' : '12px 30px', borderRadius: '30px', fontSize: isMobile ? '1rem' : '1.1rem', fontWeight: 'bold', border: `1px solid ${theme.bg === '#0f172a' ? '#334155' : '#cbd5e1'}`, boxShadow: theme.bg === '#f8fafc' ? '0 4px 10px rgba(0,0,0,0.05)' : 'none' }}>
            {t.btnGithub}
          </a>
        </div>
      </div>
    </Scroll>
  );
}

// 8. APP UTAMA
export default function App() {
  const [scrollEl, setScrollEl] = useState(null);
  const [lang, setLang] = useState('id'); 
  const [isDarkMode, setIsDarkMode] = useState(true); 
  const { isMobile } = useWindowSize();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Kunci utama agar setiap diklik menu, teks mengetik mengulang dari nol!
  const [navTrigger, setNavTrigger] = useState(0); 

  const t = textData[lang]; 

  const theme = isDarkMode ? {
    bg: '#0f172a',
    text: 'white',
    subtext: '#94a3b8',
    cardBg: 'rgba(30, 41, 59, 0.8)',
    cardSolid: '#1e293b',
    navText: '#cbd5e1',
    btnBg: '#334155'
  } : {
    bg: '#f8fafc',
    text: '#0f172a',
    subtext: '#475569',
    cardBg: 'rgba(255, 255, 255, 0.6)',
    cardSolid: '#ffffff',
    navText: '#475569',
    btnBg: '#e2e8f0'
  };

  const scrollToSection = (pageIndex) => {
    if (scrollEl) {
      scrollEl.scrollTo({ top: pageIndex * window.innerHeight, behavior: 'smooth' });
    }
    setNavTrigger(prev => prev + 1); 
    if (isMenuOpen) setIsMenuOpen(false);
  };

  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: theme.bg, transition: 'background-color 0.5s ease', overflow: 'hidden', fontFamily: 'sans-serif' }}>
      
      <style>{`
        @keyframes blink { 50% { opacity: 0; } }
        @keyframes revealBox { to { opacity: 1; } }
      `}</style>

      {/* HAMBURGER ICON */}
      {isMobile && (
        <div 
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          style={{ position: 'absolute', top: '25px', left: '20px', zIndex: 1100, cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '6px' }}
        >
          <div style={{ width: '30px', height: '3px', backgroundColor: theme.text, transition: 'all 0.3s', borderRadius: '3px', transform: isMenuOpen ? 'rotate(45deg) translate(6px, 6px)' : 'none' }}></div>
          <div style={{ width: '30px', height: '3px', backgroundColor: theme.text, transition: 'all 0.3s', borderRadius: '3px', opacity: isMenuOpen ? 0 : 1 }}></div>
          <div style={{ width: '30px', height: '3px', backgroundColor: theme.text, transition: 'all 0.3s', borderRadius: '3px', transform: isMenuOpen ? 'rotate(-45deg) translate(6px, -7px)' : 'none' }}></div>
        </div>
      )}

      {/* OVERLAY MENU MOBILE */}
      {isMobile && (
        <div style={{ 
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100vh', 
          backgroundColor: theme.bg, zIndex: 1050, 
          display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: '35px',
          opacity: isMenuOpen ? 1 : 0, visibility: isMenuOpen ? 'visible' : 'hidden', transition: 'all 0.4s ease'
        }}>
          {t.nav.map((item, index) => (
            <span key={index} onClick={() => scrollToSection(index)} style={{ cursor: 'pointer', color: theme.text, fontSize: '1.8rem', fontWeight: 'bold', letterSpacing: '2px' }}>
              {item}
            </span>
          ))}
        </div>
      )}

      {/* TOMBOL BAHASA & TEMA */}
      <div style={{ position: 'absolute', top: isMobile ? '15px' : '30px', right: isMobile ? '15px' : '50px', display: 'flex', gap: '10px', zIndex: 1000 }}>
        <button onClick={() => { setLang(lang === 'id' ? 'en' : 'id'); setNavTrigger(prev => prev + 1); }} style={{ cursor: 'pointer', padding: isMobile ? '8px 12px' : '10px 15px', borderRadius: '20px', border: 'none', backgroundColor: theme.btnBg, color: theme.text, fontWeight: 'bold', fontSize: isMobile ? '0.8rem' : '1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          {lang === 'id' ? '🇬🇧 EN' : '🇮🇩 ID'}
        </button>
        <button onClick={() => setIsDarkMode(!isDarkMode)} style={{ cursor: 'pointer', padding: isMobile ? '8px 12px' : '10px 15px', borderRadius: '20px', border: 'none', backgroundColor: theme.btnBg, color: theme.text, fontSize: isMobile ? '0.9rem' : '1.1rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          {isDarkMode ? '☀️' : '🌙'}
        </button>
      </div>

      {/* NAVBAR DESKTOP */}
      {!isMobile && (
        <nav style={{ position: 'absolute', top: 0, width: '100%', padding: '35px 0', display: 'flex', justifyContent: 'center', gap: '40px', zIndex: 999, color: theme.navText, fontWeight: 'bold', letterSpacing: '1px' }}>
          {t.nav.map((item, index) => (
            <span key={index} onClick={() => scrollToSection(index)} style={{ cursor: 'pointer', transition: 'color 0.3s' }} onMouseOver={(e)=>e.target.style.color='#38bdf8'} onMouseOut={(e)=>e.target.style.color=theme.navText}>
              {item}
            </span>
          ))}
        </nav>
      )}

      {/* CANVAS 3D */}
      <Canvas 
        shadows 
        camera={{ position: [0, 0, 8], fov: 45 }}
        dpr={[1, 1.5]} 
        gl={{ powerPreference: "high-performance", antialias: true }} 
      >
        <Environment preset={isDarkMode ? "night" : "city"} />
        <Suspense fallback={<Html center><h2 style={{color: '#38bdf8'}}>Loading 3D...</h2></Html>}>
          <ambientLight intensity={isDarkMode ? 0.3 : 0.8} />
          <directionalLight castShadow position={[5, 10, 5]} intensity={1.5} shadow-mapSize={[512, 512]} />
          <pointLight position={[-2, 2, 1]} intensity={1.5} color={isDarkMode ? "#a855f7" : "#38bdf8"} distance={10} /> 
          <CameraRig />

          <ScrollControls pages={isMobile ? 6 : 5} damping={0.2}>
             <ScrollManager onReady={setScrollEl} />
             <Scene3D />
             <AvatarSaya />
             
             {/* KUNCI RAHASIA: Memaksa semua teks direset saat navigasi diklik! */}
             <CVContent key={navTrigger} lang={lang} theme={theme} />
             
          </ScrollControls>
        </Suspense>
      </Canvas>
    </div>
  );
}