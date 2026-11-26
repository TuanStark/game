export const CHARACTERS = [
    {
        id: 'bo',
        name: 'Bo',
        species: 'BOY',
        tagline: 'Cậu bé năng động, cân bằng công thủ mọi vị trí.',
        bgRingColor: '#dbeafe',
        stats: { power: 3, speed: 3, control: 4, spin: 3 },
        passiveName: 'Học Nhanh',
        passiveDesc: '+15% tốc độ tích Ultimate khi đánh Perfect.',
        ultName: 'Super Rally',
        ultDesc: '2 cú đánh kế tiếp tự động Perfect & +25% tốc độ.',
        ultType: 'super_rally',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xfde047,
            secondary: 0x3b82f6,
            skin: 0xfde2ce,
            accent: 0x5c78b8,
            headband: 0x5c3a21
        }
    },
    {
        id: 'mochi',
        name: 'Mochi',
        species: 'CAT',
        tagline: 'Mèo mướp nhanh nhẹn, cứu bóng sát lưới siêu đỉnh.',
        bgRingColor: '#fce7f3',
        stats: { power: 2, speed: 5, control: 3, spin: 4 },
        passiveName: 'Bước Chân Mèo',
        passiveDesc: 'Đổi hướng tức thời không mất đà.',
        ultName: 'Shadow Dash',
        ultDesc: 'Lướt nhanh tới điểm bóng rơi và bỏ nhỏ hiểm hóc.',
        ultType: 'shadow_dash',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xf7a440,
            secondary: 0xf9a8d4,
            skin: 0xfff3e0,
            accent: 0xf48fb1,
            headband: 0xf48fb1
        }
    },
    {
        id: 'barnaby',
        name: 'Barnaby',
        species: 'BEAR',
        tagline: 'Bác Gấu khổng lồ với cú Smash như thiên thạch.',
        bgRingColor: '#ffedd5',
        stats: { power: 5, speed: 2, control: 3, spin: 2 },
        passiveName: 'Bức Tường Vững Chãi',
        passiveDesc: 'Miễn nhiễm đẩy lùi khi đỡ Smash đối thủ.',
        ultName: 'Meteor Smash',
        ultDesc: 'Đập bóng thiên thạch đẩy lùi đối thủ 1.5m.',
        ultType: 'meteor_smash',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0x9c5a2d,
            secondary: 0x5b9bd5,
            skin: 0xd99b66,
            accent: 0xef4444,
            headband: 0xef4444
        }
    },
    {
        id: 'pip',
        name: 'Pip',
        species: 'ROBOT',
        tagline: 'Robot biểu cảm tinh quái, bậc thầy xoáy & lừa bóng.',
        bgRingColor: '#ccfbf1',
        stats: { power: 2, speed: 3, control: 4, spin: 5 },
        passiveName: 'Tính Toán Quỹ Đạo',
        passiveDesc: 'Hiện đường bay dự kiến của bóng đối thủ sớm.',
        ultName: 'Glitch Ball',
        ultDesc: 'Bóng phân thân thành 2 quả khi bay qua lưới!',
        ultType: 'glitch_ball',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xf8fafc,
            secondary: 0x99f6e4,
            skin: 0x111827,
            accent: 0xfb923c,
            headband: 0x5eead4
        }
    },
    {
        id: 'rose',
        name: 'Rose',
        species: 'GRANNY',
        tagline: 'Bà Nội xì-tin, bỏ nhỏ sát mép lưới cực khó chịu.',
        bgRingColor: '#f3e8ff',
        stats: { power: 3, speed: 2, control: 5, spin: 4 },
        passiveName: 'Kinh Nghiệm Dày Dạn',
        passiveDesc: 'Các cú Dink / Drop luôn rơi sát mép lưới.',
        ultName: 'Tea Time',
        ultDesc: 'Lốp bóng tạo làn khói trà làm chậm đối thủ 3s.',
        ultType: 'tea_time',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xc084fc,
            secondary: 0xa855f7,
            skin: 0xfde2ce,
            accent: 0xf472b6,
            headband: 0xe2e8f0
        }
    },
    {
        id: 'sunny',
        name: 'Sunny',
        species: 'CORGI',
        tagline: 'Cún Corgi siêu quậy, áp sát lưới cực nhanh.',
        bgRingColor: '#fef3c7',
        stats: { power: 4, speed: 4, control: 2, spin: 2 },
        passiveName: 'Săn Bóng',
        passiveDesc: '+20% tốc độ chạy khi đứng gần lưới.',
        ultName: 'Rocket Volley',
        ultDesc: 'Lao lên lưới tung cú Volley tên lửa siêu tốc.',
        ultType: 'rocket_volley',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xfb923c,
            secondary: 0xfef3c7,
            skin: 0xfffbeb,
            accent: 0xef4444,
            headband: 0x38bdf8
        }
    },
    {
        id: 'pomu',
        name: 'Pomu',
        species: 'BUNNY',
        tagline: 'Phản xạ nhanh thoăn thoắt ở khu vực sát lưới.',
        bgRingColor: '#ffe4e6',
        stats: { power: 3, speed: 4, control: 4, spin: 3 },
        passiveName: 'Tai Thính',
        passiveDesc: 'Tăng tầm đón bóng khi nhảy Smash.',
        ultName: 'Super Rally',
        ultDesc: '2 cú đánh kế tiếp tự động Perfect & tăng lực.',
        ultType: 'super_rally',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xfda4af,
            secondary: 0x93c5fd,
            skin: 0xfff5f5,
            accent: 0xf472b6,
            headband: 0xf472b6
        }
    },
    {
        id: 'panko',
        name: 'Panko',
        species: 'PANDA',
        tagline: 'Gấu trúc điềm tĩnh, phòng thủ cuối sân cực chắc.',
        bgRingColor: '#e2e8f0',
        stats: { power: 4, speed: 3, control: 4, spin: 3 },
        passiveName: 'Tâm Bất Biến',
        passiveDesc: 'Mở rộng nhẹ vùng Perfect Timing.',
        ultName: 'Meteor Smash',
        ultDesc: 'Cú đập uy lực đẩy lùi đối thủ về cuối sân.',
        ultType: 'meteor_smash',
        unlockType: 'free',
        unlockTarget: 0,
        palette: {
            primary: 0xf8fafc,
            secondary: 0x4ade80,
            skin: 0xffffff,
            accent: 0xf43f5e,
            headband: 0xf43f5e
        }
    },
    {
        id: 'ribbi',
        name: 'Ribbi',
        species: 'FROG',
        tagline: 'Chú ếch xanh bật nhảy cực cao để đập Smash.',
        bgRingColor: '#dcfce7',
        stats: { power: 4, speed: 4, control: 3, spin: 3 },
        passiveName: 'Bật Nhảy Lò Xo',
        passiveDesc: 'Nhảy cao hơn +18% khi thực hiện Jump Smash.',
        ultName: 'Rocket Volley',
        ultDesc: 'Cú đập tốc độ cao cắm thẳng xuống sân.',
        ultType: 'rocket_volley',
        unlockType: 'wins',
        unlockTarget: 1,
        palette: {
            primary: 0x4ade80,
            secondary: 0xf43f5e,
            skin: 0x86efac,
            accent: 0xfacc15,
            headband: 0xfacc15
        }
    },
    {
        id: 'yuzu',
        name: 'Yuzu',
        species: 'DUCKLING',
        tagline: 'Vịt con vàng óng, chuyên những cú cắt xoáy điệu nghệ.',
        bgRingColor: '#fef9c3',
        stats: { power: 2, speed: 4, control: 4, spin: 4 },
        passiveName: 'Cánh Mềm',
        passiveDesc: 'Tăng +12% độ xoáy cho các cú Soft / Dink.',
        ultName: 'Tea Time',
        ultDesc: 'Bóng rơi tạo vùng làm chậm đối thủ.',
        ultType: 'tea_time',
        unlockType: 'wins',
        unlockTarget: 3,
        palette: {
            primary: 0xfde047,
            secondary: 0x38bdf8,
            skin: 0xfef08a,
            accent: 0xf97316,
            headband: 0x38bdf8
        }
    },
    {
        id: 'momo',
        name: 'Momo',
        species: 'AXOLOTL',
        tagline: 'Kỳ nhông hồng đáng yêu, lướt Dive cứu bóng không mỏi.',
        bgRingColor: '#f5d0fe',
        stats: { power: 3, speed: 4, control: 3, spin: 4 },
        passiveName: 'Lướt Sóng',
        passiveDesc: 'Giảm thời gian hồi khi bay người Dive.',
        ultName: 'Shadow Dash',
        ultDesc: 'Dịch chuyển tới điểm bóng rơi và bỏ nhỏ.',
        ultType: 'shadow_dash',
        unlockType: 'wins',
        unlockTarget: 5,
        palette: {
            primary: 0xf472b6,
            secondary: 0x818cf8,
            skin: 0xfbcfe8,
            accent: 0xe879f9,
            headband: 0x818cf8
        }
    },
    {
        id: 'mallow',
        name: 'Mallow',
        species: 'SHEEP',
        tagline: 'Cừu bông mềm mại, bậc thầy điều bóng cuối sân.',
        bgRingColor: '#e0f2fe',
        stats: { power: 3, speed: 3, control: 5, spin: 3 },
        passiveName: 'Len Bông Êm Ái',
        passiveDesc: 'Tăng độ chính xác khi Lob sâu cuối sân.',
        ultName: 'Glitch Ball',
        ultDesc: 'Bóng phân thân đánh lạc hướng đối thủ.',
        ultType: 'glitch_ball',
        unlockType: 'shop',
        unlockTarget: 350,
        palette: {
            primary: 0xf8fafc,
            secondary: 0x60a5fa,
            skin: 0xfde6d8,
            accent: 0xf472b6,
            headband: 0x60a5fa
        }
    }
];
export function getCharacterById(id) {
    return CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];
}
/**
 * Generates a crisp, cozy Birdie-Bash style SVG portrait badge for UI grids & scoreboards.
 */
export function getCharacterAvatarDataUrl(id) {
    const c = getCharacterById(id);
    const bg = c.bgRingColor;
    const skin = '#' + c.palette.skin.toString(16).padStart(6, '0');
    const pri = '#' + c.palette.primary.toString(16).padStart(6, '0');
    const band = '#' + c.palette.headband.toString(16).padStart(6, '0');
    let extra = '';
    if (id === 'bo') {
        extra = `<path d="M16 30 C16 14,48 14,48 30 Z" fill="#5c78b8" stroke="#3b2620" stroke-width="2.5"/>`;
    }
    else if (id === 'mochi' || id === 'sunny') {
        extra = `<polygon points="15,28 20,11 27,24" fill="${pri}" stroke="#3b2620" stroke-width="2"/>
             <polygon points="49,28 44,11 37,24" fill="${pri}" stroke="#3b2620" stroke-width="2"/>`;
    }
    else if (id === 'barnaby' || id === 'panko') {
        const earCol = id === 'panko' ? '#1e293b' : pri;
        extra = `<circle cx="17" cy="18" r="7" fill="${earCol}" stroke="#3b2620" stroke-width="2"/>
             <circle cx="47" cy="18" r="7" fill="${earCol}" stroke="#3b2620" stroke-width="2"/>`;
    }
    else if (id === 'pomu') {
        extra = `<rect x="20" y="5" width="8" height="20" rx="4" fill="#fff5f5" stroke="#3b2620" stroke-width="2"/>
             <rect x="36" y="5" width="8" height="20" rx="4" fill="#fff5f5" stroke="#3b2620" stroke-width="2"/>`;
    }
    else if (id === 'ribbi') {
        extra = `<circle cx="22" cy="17" r="6" fill="#4ade80" stroke="#3b2620" stroke-width="2"/>
             <circle cx="42" cy="17" r="6" fill="#4ade80" stroke="#3b2620" stroke-width="2"/>`;
    }
    else if (id === 'pip') {
        extra = `<rect x="17" y="21" width="30" height="19" rx="6" fill="#111827" stroke="#3b2620" stroke-width="2"/>
             <path d="M23 30 Q26 26 29 30 M35 30 Q38 26 41 30" stroke="#5eead4" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
    }
    const faceFeatures = id === 'pip'
        ? `<path d="M16 19 H48" stroke="#fb923c" stroke-width="4" stroke-linecap="round"/>`
        : `<circle cx="25" cy="32" r="3" fill="#2d1c16"/>
         <circle cx="39" cy="32" r="3" fill="#2d1c16"/>
         <circle cx="24" cy="31" r="1" fill="#fff"/>
         <circle cx="38" cy="31" r="1" fill="#fff"/>
         <path d="M28 38 Q32 42 36 38" stroke="#3b2620" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="31" fill="${bg}"/>
    <circle cx="32" cy="54" r="16" fill="${pri}" stroke="#3b2620" stroke-width="2.2"/>
    ${extra}
    <circle cx="32" cy="33" r="16" fill="${id === 'bo' || id === 'rose' ? skin : id === 'pip' ? '#f8fafc' : pri}" stroke="#3b2620" stroke-width="2.2"/>
    ${id === 'mochi' || id === 'barnaby' || id === 'rose' || id === 'pomu' ? `<path d="M17 24 Q32 20 47 24" stroke="${band}" stroke-width="4.5" fill="none" stroke-linecap="round"/>` : ''}
    ${faceFeatures}
  </svg>`;
    return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
