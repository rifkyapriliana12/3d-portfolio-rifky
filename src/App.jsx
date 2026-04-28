import { Suspense, useRef, useState, useEffect, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ScrollControls, Scroll, Html, useGLTF, Float, useScroll, useFBX, useAnimations, Environment, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';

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
  useFrame((state) => {
    let mouseX = 0;
    let mouseY = 0;
    if (state.pointer) { mouseX = state.pointer.x; mouseY = state.pointer.y; } 
    else if (state.mouse) { mouseX = state.mouse.x; mouseY = state.mouse.y; }

    state.camera.position.x = THREE.MathUtils.lerp(state.camera.position.x, mouseX * 0.5, 0.05);
    state.camera.position.y = THREE.MathUtils.lerp(state.camera.position.y, mouseY * 0.5, 0.05);
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

// 3. KOMPONEN AVATAR DINAMIS
function AvatarSaya() {
  const avatarGroup = useRef();
  const scroll = useScroll();
  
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
    walkClone.name = 'HappyWalk';
    typeClone.name = 'Typing';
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

  useEffect(() => {
    if (actions && actions['HappyWalk']) actions['HappyWalk'].reset().play();
  }, [actions]);

  useFrame((state) => {
    const offset = scroll.offset; 
    let targetAvatarY = -15; 
    let targetAvatarScale = 0; 
    let targetAnim = 'HappyWalk'; 

    if (offset > 0.15 && offset < 0.6) {
      targetAvatarY = -2.8; 
      targetAvatarScale = 0.024; 
      targetAnim = 'HappyWalk';
    } 
    else if (offset > 0.8) {
      targetAvatarY = -2.8;
      targetAvatarScale = 0.024; 
      targetAnim = 'Typing';
    }

    if (currentAnim.current !== targetAnim && actions[targetAnim] && actions[currentAnim.current]) {
      actions[currentAnim.current].fadeOut(0.5); 
      actions[targetAnim].reset().fadeIn(0.5).play(); 
      currentAnim.current = targetAnim;
    }

    avatarGroup.current.position.y = THREE.MathUtils.lerp(avatarGroup.current.position.y, targetAvatarY, 0.1);
    avatarGroup.current.scale.setScalar(THREE.MathUtils.lerp(avatarGroup.current.scale.x, targetAvatarScale, 0.1));
    avatarGroup.current.rotation.y = -0.4 + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
  });

  return (
    <group ref={avatarGroup} position={[1.2, -15, 0]}>
       <Float speed={1} floatIntensity={0.05}>
         <primitive object={avatar} />
       </Float>
       <ContactShadows position={[0, 0, 0]} opacity={0.6} scale={15} blur={2} far={4} color="#000000" />
    </group>
  );
}

// 4. KOMPONEN MEJA PC
function Scene3D() {
  const pc = useGLTF('/desktop.glb'); 
  const pcGroup = useRef();
  const scroll = useScroll();

  useMemo(() => {
    pc.scene.traverse((child) => {
      if (child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
    });
  }, [pc]);

  useFrame((state) => {
    const offset = scroll.offset;
    let targetPcY = 5; 
    let targetPcScale = 0; 

    if (offset < 0.1) {
      targetPcY = -1.5; 
      targetPcScale = 1.2; 
    }

    pcGroup.current.position.y = THREE.MathUtils.lerp(pcGroup.current.position.y, targetPcY, 0.1);
    pcGroup.current.scale.setScalar(THREE.MathUtils.lerp(pcGroup.current.scale.x, targetPcScale, 0.1));
    pcGroup.current.rotation.y = -1.57 + Math.sin(state.clock.elapsedTime * 0.5) * 0.05;
  });

  return (
    <group ref={pcGroup} position={[1.2, -1.5, 0]}>
       <Float speed={1.5} floatIntensity={0.1}>
         <primitive object={pc.scene} />
       </Float>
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

// 6A. TYPEWRITER UNTUK BERANDA (Langsung Ngetik Tanpa Sensor)
function TypewriterEffect({ text, speed = 80, delay = 0 }) {
  const textRef = useRef(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let timeout;
    let isMounted = true;
    const el = textRef.current;
    if (!el) return;

    el.textContent = ""; 
    setIsDone(false);
    
    const type = (index) => {
      if (!isMounted) return;
      el.textContent = text.substring(0, index); 
      if (index < text.length) {
        timeout = setTimeout(() => type(index + 1), speed);
      } else {
        setIsDone(true); 
      }
    };
    timeout = setTimeout(() => type(1), delay);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
    };
  }, [text, speed, delay]);

  return (
    <>
      <span ref={textRef}></span>
      <span style={{ 
        animation: isDone ? 'none' : 'blink 1s infinite step-end',
        borderRight: isDone ? 'none' : '4px solid',
        marginLeft: '4px'
      }}></span>
    </>
  );
}

// 6B. KOTAK BIRU BERANDA (DELAYED)
function DelayedBox({ text, delay }) {
  const [show, setShow] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (hasLoaded) { setShow(true); return; }
    const timer = setTimeout(() => { setShow(true); setHasLoaded(true); }, delay);
    return () => clearTimeout(timer);
  }, [delay, hasLoaded]);

  if (!show) return <div style={{ minHeight: '3.5rem', marginTop: '10px' }}></div>;

  return (
    <div style={{ minHeight: '3.5rem', marginTop: '10px' }}>
      <div style={{ backgroundColor: '#2563eb', color: 'white', padding: '10px 20px', display: 'inline-block', width: 'fit-content', transform: 'rotate(-2deg)', fontSize: '1.5rem', fontWeight: 'bold', boxShadow: '0px 4px 10px rgba(37, 99, 235, 0.3)' }}>
        <TypewriterEffect text={text} speed={80} delay={0} />
      </div>
    </div>
  );
}

// 6C. SCROLL TYPEWRITER (Sensor Canggih untuk teks di bawah, ngetik pas di-scroll)
function ScrollTypewriter({ text, speed = 30, delay = 0 }) {
  const textRef = useRef(null);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    let timeout;
    let isMounted = true;
    const el = textRef.current;
    if (!el) return;

    el.textContent = "";
    setIsDone(false);
    let started = false;

    const type = (index) => {
      if (!isMounted) return;
      el.textContent = text.substring(0, index);
      if (index < text.length) {
        timeout = setTimeout(() => type(index + 1), speed);
      } else {
        setIsDone(true);
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        started = true;
        timeout = setTimeout(() => type(1), delay);
        observer.disconnect(); // Copot sensor setelah selesai ngetik
      }
    }, { threshold: 0.1 }); // Bereaksi saat tulisan terlihat 10% di layar

    observer.observe(el);

    return () => {
      isMounted = false;
      clearTimeout(timeout);
      observer.disconnect();
    };
  }, [text, speed, delay]);

  return (
    <>
      <span ref={textRef}></span>
      <span style={{
        animation: isDone ? 'none' : 'blink 1s infinite step-end',
        borderRight: isDone ? 'none' : '2px solid',
        marginLeft: '2px'
      }}></span>
    </>
  );
}

// 7. KOMPONEN TEKS HTML (FULL TYPEWRITER)
function CVContent({ lang, theme }) {
  const t = textData[lang];
  return (
    <Scroll html style={{ width: '100%' }}>
      {/* 0. BERANDA */}
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingLeft: '8vw' }}>
        <h1 style={{ fontSize: '4.5rem', margin: 0, color: theme.text, fontWeight: 'bold', transition: 'color 0.5s ease', textShadow: theme.bg === '#0f172a' ? '0px 4px 15px rgba(0,0,0,0.5)' : 'none', minHeight: '5.5rem' }}>
          <TypewriterEffect text="Rifky Apriliana Arya Putra" speed={80} delay={500} />
        </h1>
        <DelayedBox text={t.subtitle} delay={2800} />
      </div>

      {/* 1. TENTANG SAYA */}
      <div style={{ height: '100vh', padding: '8vw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ maxWidth: '650px', backgroundColor: theme.cardBg, padding: '35px', borderRadius: '20px', borderLeft: '5px solid #38bdf8', backdropFilter: 'blur(15px)', transition: 'background-color 0.5s ease', boxShadow: theme.cardBg === 'rgba(255, 255, 255, 0.85)' ? '0 10px 30px rgba(0,0,0,0.08)' : '0 10px 30px rgba(0,0,0,0.5)' }}>
          <h2 style={{ fontSize: '2.5rem', color: theme.text, margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.aboutTitle} speed={60} delay={0} />
          </h2>
          <p style={{ color: theme.subtext, fontSize: '1.05rem', lineHeight: '1.6', margin: '0 0 20px 0' }}>
            <ScrollTypewriter text={t.aboutDesc} speed={15} delay={500} />
          </p>
          <h3 style={{ color: '#38bdf8', fontSize: '1.3rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.expTitle} speed={50} delay={1500} />
          </h3>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: '1.1rem' }}>
            <ScrollTypewriter text={t.exp1Role} speed={30} delay={2000} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.95rem', lineHeight: '1.5', margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.exp1Desc} speed={15} delay={2800} />
          </p>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: '1.1rem' }}>
            <ScrollTypewriter text={t.exp2Role} speed={30} delay={4500} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.95rem', lineHeight: '1.5', margin: 0 }}>
            <ScrollTypewriter text={t.exp2Desc} speed={15} delay={5300} />
          </p>
        </div>
      </div>

      {/* 2. KEAHLIAN & ORGANISASI */}
      <div style={{ height: '100vh', padding: '8vw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ maxWidth: '650px', backgroundColor: theme.cardBg, padding: '35px', borderRadius: '20px', borderLeft: '5px solid #10b981', backdropFilter: 'blur(15px)', transition: 'background-color 0.5s ease', boxShadow: theme.cardBg === 'rgba(255, 255, 255, 0.85)' ? '0 10px 30px rgba(0,0,0,0.08)' : '0 10px 30px rgba(0,0,0,0.5)' }}>
          <h2 style={{ fontSize: '2.5rem', color: theme.text, margin: '0 0 15px 0' }}>
            <ScrollTypewriter text={t.skillsTitle} speed={60} delay={0} />
          </h2>
          <h3 style={{ color: '#10b981', fontSize: '1.2rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.orgTitle} speed={50} delay={500} />
          </h3>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: '1.05rem' }}>
            <ScrollTypewriter text={t.org1Role} speed={30} delay={1000} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.95rem', lineHeight: '1.5', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.org1Desc} speed={15} delay={1500} />
          </p>
          <h4 style={{ color: theme.text, margin: '0 0 5px 0', fontSize: '1.05rem' }}>
            <ScrollTypewriter text={t.org2Role} speed={30} delay={2500} />
          </h4>
          <p style={{ color: theme.subtext, fontSize: '0.95rem', lineHeight: '1.5', margin: '0 0 20px 0' }}>
            <ScrollTypewriter text={t.org2Desc} speed={15} delay={3000} />
          </p>
          <h3 style={{ color: '#10b981', fontSize: '1.2rem', margin: '0 0 10px 0' }}>
            <ScrollTypewriter text={t.techTitle} speed={50} delay={4000} />
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {t.skillsList.map((skill, idx) => (
              <span key={idx} style={{ backgroundColor: theme.btnBg, color: theme.text, padding: '8px 15px', borderRadius: '20px', fontSize: '0.9rem', fontWeight: 'bold', transition: 'all 0.5s ease', border: `1px solid ${theme.bg === '#0f172a' ? '#334155' : '#cbd5e1'}` }}>
                <ScrollTypewriter text={skill} speed={40} delay={4500 + (idx * 250)} />
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* 3. PROYEK */}
      <div style={{ height: '100vh', padding: '5vw 8vw', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <h2 style={{ fontSize: '3rem', color: theme.text, marginBottom: '30px' }}>
          <ScrollTypewriter text={`${t.projTitle1} ${t.projTitle2}`} speed={60} delay={0} />
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', maxWidth: '65vw' }}>
          {/* Card 1 */}
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', transition: 'all 0.3s', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="SITANGGA (2025)" speed={40} delay={800} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj1Desc} speed={15} delay={1300} />
            </p>
          </div>
          {/* Card 2 */}
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', transition: 'all 0.3s', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="Auto Warehouse (2025)" speed={40} delay={2300} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj2Desc} speed={15} delay={2800} />
            </p>
          </div>
          {/* Card 3 */}
          <div style={{ backgroundColor: theme.cardSolid, borderRadius: '20px', padding: '25px', transition: 'all 0.3s', cursor: 'pointer', boxShadow: theme.cardSolid === '#ffffff' ? '0 10px 25px rgba(0,0,0,0.08)' : '0 10px 25px rgba(0,0,0,0.4)' }}>
            <h3 style={{ color: theme.text, fontSize: '1.4rem', margin: '0 0 5px 0' }}>
              <ScrollTypewriter text="Inventory System (2024)" speed={40} delay={3800} />
            </h3>
            <p style={{ color: theme.subtext, fontSize: '0.9rem', lineHeight: '1.5', margin: 0 }}>
              <ScrollTypewriter text={t.proj3Desc} speed={15} delay={4300} />
            </p>
          </div>
        </div>
      </div>

      {/* 4. KONTAK */}
      <div style={{ height: '100vh', padding: '8vw', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-start', textAlign: 'left' }}>
        <h2 style={{ fontSize: '4rem', color: theme.text, margin: '0 0 20px 0' }}>
          <ScrollTypewriter text={t.contactTitle} speed={60} delay={0} />
        </h2>
        <p style={{ color: theme.subtext, fontSize: '1.2rem', maxWidth: '500px', marginBottom: '40px', lineHeight: '1.8' }}>
          <ScrollTypewriter text={t.contactDesc} speed={20} delay={800} />
        </p>
        <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
          <a href="mailto:rifkiapriliana12@gmail.com" style={{ textDecoration: 'none', backgroundColor: '#f43f5e', color: 'white', padding: '12px 30px', borderRadius: '30px', fontSize: '1.1rem', fontWeight: 'bold', transition: 'transform 0.3s', boxShadow: '0 4px 15px rgba(244, 63, 94, 0.4)' }} onMouseOver={(e)=>e.currentTarget.style.transform='scale(1.05)'} onMouseOut={(e)=>e.currentTarget.style.transform='scale(1)'}>
            {t.btnEmail}
          </a>
          <a href="https://github.com/rifkyapriliana12" target="_blank" rel="noreferrer" style={{ textDecoration: 'none', backgroundColor: theme.btnBg, color: theme.text, padding: '12px 30px', borderRadius: '30px', fontSize: '1.1rem', fontWeight: 'bold', transition: 'all 0.3s', border: `1px solid ${theme.bg === '#0f172a' ? '#334155' : '#cbd5e1'}`, boxShadow: theme.bg === '#f8fafc' ? '0 4px 10px rgba(0,0,0,0.05)' : 'none' }} onMouseOver={(e)=>e.currentTarget.style.transform='scale(1.05)'} onMouseOut={(e)=>e.currentTarget.style.transform='scale(1)'}>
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
  };

  return (
    <div style={{ width: '100vw', height: '100vh', backgroundColor: theme.bg, transition: 'background-color 0.5s ease', overflow: 'hidden', fontFamily: 'sans-serif' }}>
      
      {/* CSS untuk efek kedip kursor ketik */}
      <style>{`
        @keyframes blink { 50% { opacity: 0; } }
      `}</style>

      {/* TOMBOL BAHASA & TEMA */}
      <div style={{ position: 'absolute', top: '30px', right: '50px', display: 'flex', gap: '15px', zIndex: 1000 }}>
        <button onClick={() => setLang(lang === 'id' ? 'en' : 'id')} style={{ cursor: 'pointer', padding: '10px 15px', borderRadius: '20px', border: 'none', backgroundColor: theme.btnBg, color: theme.text, fontWeight: 'bold', transition: 'all 0.3s', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          {lang === 'id' ? '🇬🇧 Switch to English' : '🇮🇩 Ganti ke Indonesia'}
        </button>
        <button onClick={() => setIsDarkMode(!isDarkMode)} style={{ cursor: 'pointer', padding: '10px 15px', borderRadius: '20px', border: 'none', backgroundColor: theme.btnBg, color: theme.text, fontSize: '1.1rem', transition: 'all 0.3s', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          {isDarkMode ? '☀️ Terang' : '🌙 Gelap'}
        </button>
      </div>

      <nav style={{ position: 'absolute', top: 0, width: '100%', padding: '35px 0', display: 'flex', justifyContent: 'center', gap: '40px', zIndex: 999, color: theme.navText, fontWeight: 'bold', letterSpacing: '1px' }}>
        {t.nav.map((item, index) => (
          <span key={index} onClick={() => scrollToSection(index)} style={{ cursor: 'pointer', transition: 'color 0.3s' }} onMouseOver={(e)=>e.target.style.color='#38bdf8'} onMouseOut={(e)=>e.target.style.color=theme.navText}>
            {item}
          </span>
        ))}
      </nav>

      {/* CANVAS 3D (Sudah Dioptimasi agar Kipas Laptop Tenang) */}
      <Canvas 
        shadows 
        camera={{ position: [0, 0, 8], fov: 45 }}
        dpr={[1, 1.5]} // SANGAT PENTING: Membatasi resolusi pixel agar GPU tidak kerja rodi
        gl={{ powerPreference: "high-performance", antialias: true }} 
      >
        <Environment preset={isDarkMode ? "night" : "city"} />
        
        <Suspense fallback={<Html center><h2 style={{color: '#38bdf8'}}>Loading 3D...</h2></Html>}>
          <ambientLight intensity={isDarkMode ? 0.3 : 0.8} />
          
          {/* Resolusi bayangan diturunkan dari 1024 ke 512 (Tidak terlalu terlihat bedanya, tapi sangat meringankan GPU) */}
          <directionalLight castShadow position={[5, 10, 5]} intensity={1.5} shadow-mapSize={[512, 512]} />
          <pointLight position={[-2, 2, 1]} intensity={1.5} color={isDarkMode ? "#a855f7" : "#38bdf8"} distance={10} /> 
          
          <CameraRig />

          <ScrollControls pages={5} damping={0.2}>
             <ScrollManager onReady={setScrollEl} />
             <Scene3D />
             <AvatarSaya />
             <CVContent lang={lang} theme={theme} />
          </ScrollControls>
        </Suspense>
      </Canvas>
    </div>
  );
}