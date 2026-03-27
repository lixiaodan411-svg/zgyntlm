import type { Work, Period, UserVoteState, WorkImage } from './types'

// Generate placeholder image URLs using picsum with seeds for consistency
const img = (seed: number) => `https://picsum.photos/seed/${seed}/220/150`

// Helper to spread prompt data onto WorkImage
function spreadPrompt(p?: { text?: string; screenshots?: string[]; file?: WorkImage['promptFile'] }): Partial<WorkImage> {
  if (!p) return {}
  const result: Partial<WorkImage> = {}
  if (p.text) result.promptText = p.text
  if (p.screenshots) result.promptScreenshots = p.screenshots
  if (p.file) result.promptFile = p.file
  return result
}

// ─── Current Periods (one per department) ───

export const CURRENT_PERIODS: Period[] = [
  {
    id: 'p-2026-03-d1',
    title: '2026年3月',
    department: 'dept1',
    submitStart: '2026-03-01T09:00',
    submitEnd: '2026-03-20T18:00',
    voteStart: '2026-03-21T09:00',
    voteEnd: '2026-03-28T18:00',
    status: 'voting',
  },
  {
    id: 'p-2026-03-d2',
    title: '2026年3月',
    department: 'dept2',
    submitStart: '2026-03-01T09:00',
    submitEnd: '2026-03-20T18:00',
    voteStart: '2026-03-21T09:00',
    voteEnd: '2026-03-28T18:00',
    status: 'voting',
  },
]

// ─── Current Works ───

export const MOCK_WORKS: Work[] = [
  // ── dept1 Innovation ──
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i): Work => {
    const prompts: Record<number, { text?: string; screenshots?: string[]; file?: Work['images'][0]['promptFile'] }[]> = {
      1: [
        { text: 'A futuristic product photo with dynamic lighting, cinematic composition, professional studio setup' },
        { text: 'Minimalist product on marble surface, soft shadow, editorial style' },
        { text: 'Neon-lit product showcase, cyberpunk aesthetic, reflective surface' },
      ],
      2: [
        { text: 'Product floating in clouds, dreamy atmosphere, pastel colors' },
        {},
        { text: 'Underwater product photography, bubbles, caustic light' },
      ],
      3: [
        { text: 'Vintage film style product shot, grain texture, warm tones, 1970s aesthetic' },
        { file: { url: '/mock/prompt-doc.pdf', name: '生成指令说明.pdf', type: 'pdf' as const } },
        { text: 'Abstract geometric background with product, Bauhaus inspired' },
        { screenshots: [img(901), img(902)] },
      ],
      4: [
        {},
        { text: 'Product in Japanese zen garden, minimal, wabi-sabi' },
        {},
      ],
      5: [
        { text: 'Sci-fi holographic product display, blue glow, transparent surfaces' },
        { text: 'Product in tropical setting, palm leaves, golden hour light' },
        { file: { url: '/mock/prompt-doc.docx', name: 'MidJourney参数.docx', type: 'doc' as const } },
      ],
      6: [
        { text: 'Macro photography style, extreme close-up, shallow depth of field' },
        { screenshots: [img(903)] },
        { text: 'Product with splash of colorful paint, dynamic, energetic' },
        { text: 'Dark moody product shot, single spotlight, dramatic shadows' },
      ],
      7: [
        {},
        {},
        { text: 'Isometric product illustration, 3D rendered, clean lines' },
      ],
      8: [
        { text: 'Product on reflective black surface, studio lighting, luxury feel' },
        { text: 'Flat lay with props, lifestyle photography, natural light' },
        { text: 'Product exploded view, technical illustration, white background' },
      ],
    }

    const aiPrompts = prompts[i] || []
    const aiImages = [
      { id: `d1-inn-${i}-a1`, url: img(100 + i * 10 + 5), label: 'AI生成' as const, ...spreadPrompt(aiPrompts[0]) },
      { id: `d1-inn-${i}-a2`, url: img(100 + i * 10 + 6), label: 'AI生成' as const, ...spreadPrompt(aiPrompts[1]) },
      { id: `d1-inn-${i}-a3`, url: img(100 + i * 10 + 7), label: 'AI生成' as const, ...spreadPrompt(aiPrompts[2]) },
      ...(i % 3 === 0 ? [{ id: `d1-inn-${i}-a4`, url: img(100 + i * 10 + 8), label: 'AI生成' as const, ...spreadPrompt(aiPrompts[3]) }] : []),
    ]

    return {
      id: `d1-inn-${i}`,
      serialNo: i,
      category: 'innovation' as const,
      department: 'dept1' as const,
      images: [
        { id: `d1-inn-${i}-o1`, url: img(100 + i * 10), label: '原图' },
        { id: `d1-inn-${i}-o2`, url: img(100 + i * 10 + 1), label: '原图' },
        ...(i % 2 === 0 ? [{ id: `d1-inn-${i}-o3`, url: img(100 + i * 10 + 2), label: '原图' }] : []),
        ...aiImages,
      ],
      coverIndex: i % 2 === 0 ? 4 : 3,
      submitterName: ['张三', '李四', '王五', '赵六', '钱七', '孙八', '周九', '吴十'][i - 1],
      sku: `SKU-INN-${String(i).padStart(3, '0')}`,
      voteCount: [15, 12, 18, 9, 22, 7, 14, 11][i - 1],
      periodId: 'p-2026-03-d1',
    }
  }),
  // ── dept1 Excellence ──
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i): Work => ({
    id: `d1-exc-${i}`,
    serialNo: i,
    category: 'excellence',
    department: 'dept1' as const,
    images: [
      { id: `d1-exc-${i}-o1`, url: img(200 + i * 10), label: '拍摄原图' },
      { id: `d1-exc-${i}-o2`, url: img(200 + i * 10 + 1), label: '拍摄原图' },
      ...(i % 3 === 0 ? [{ id: `d1-exc-${i}-o3`, url: img(200 + i * 10 + 2), label: '拍摄原图' }] : []),
      { id: `d1-exc-${i}-p1`, url: img(200 + i * 10 + 5), label: '美工处理' },
      { id: `d1-exc-${i}-p2`, url: img(200 + i * 10 + 6), label: '美工处理' },
      { id: `d1-exc-${i}-p3`, url: img(200 + i * 10 + 7), label: '美工处理' },
      ...(i % 2 === 0 ? [{ id: `d1-exc-${i}-p4`, url: img(200 + i * 10 + 8), label: '美工处理' }] : []),
    ],
    coverIndex: i % 3 === 0 ? 4 : 3,
    submitterName: ['陈一', '林二', '黄三', '杨四', '刘五', '郑六', '谢七', '何八', '马九', '高十'][i - 1],
    sku: `SKU-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [20, 16, 25, 13, 19, 8, 21, 10, 17, 14][i - 1],
    periodId: 'p-2026-03-d1',
  })),
  // ── dept2 Innovation ──
  ...[1, 2, 3, 4, 5, 6].map((i): Work => ({
    id: `d2-inn-${i}`,
    serialNo: i,
    category: 'innovation' as const,
    department: 'dept2' as const,
    images: [
      { id: `d2-inn-${i}-o1`, url: img(700 + i * 10), label: '原图' },
      { id: `d2-inn-${i}-o2`, url: img(700 + i * 10 + 1), label: '原图' },
      { id: `d2-inn-${i}-a1`, url: img(700 + i * 10 + 5), label: 'AI生成' },
      { id: `d2-inn-${i}-a2`, url: img(700 + i * 10 + 6), label: 'AI生成' },
      { id: `d2-inn-${i}-a3`, url: img(700 + i * 10 + 7), label: 'AI生成' },
    ],
    coverIndex: 2,
    submitterName: ['吕一', '卫二', '蒋三', '沈四', '韩五', '朱六'][i - 1],
    sku: `SKU-D2-INN-${String(i).padStart(3, '0')}`,
    voteCount: [18, 14, 21, 10, 16, 9][i - 1],
    periodId: 'p-2026-03-d2',
  })),
  // ── dept2 Excellence ──
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i): Work => ({
    id: `d2-exc-${i}`,
    serialNo: i,
    category: 'excellence' as const,
    department: 'dept2' as const,
    images: [
      { id: `d2-exc-${i}-o1`, url: img(800 + i * 10), label: '拍摄原图' },
      { id: `d2-exc-${i}-o2`, url: img(800 + i * 10 + 1), label: '拍摄原图' },
      { id: `d2-exc-${i}-p1`, url: img(800 + i * 10 + 5), label: '美工处理' },
      { id: `d2-exc-${i}-p2`, url: img(800 + i * 10 + 6), label: '美工处理' },
      { id: `d2-exc-${i}-p3`, url: img(800 + i * 10 + 7), label: '美工处理' },
    ],
    coverIndex: 2,
    submitterName: ['范一', '曹二', '彭三', '程四', '袁五', '邓六', '傅七', '曾八'][i - 1],
    sku: `SKU-D2-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [22, 17, 28, 11, 20, 13, 24, 15][i - 1],
    periodId: 'p-2026-03-d2',
  })),
]

// ─── Past periods & works for archive ───

export const PAST_PERIODS: Period[] = [
  // dept1 past
  {
    id: 'p-2026-02-d1', title: '2026年2月', department: 'dept1',
    submitStart: '2026-02-01T09:00', submitEnd: '2026-02-18T18:00',
    voteStart: '2026-02-19T09:00', voteEnd: '2026-02-26T18:00', status: 'ended',
  },
  {
    id: 'p-2026-01-d1', title: '2026年1月', department: 'dept1',
    submitStart: '2026-01-02T09:00', submitEnd: '2026-01-18T18:00',
    voteStart: '2026-01-19T09:00', voteEnd: '2026-01-26T18:00', status: 'ended',
  },
  // dept2 past
  {
    id: 'p-2026-02-d2', title: '2026年2月', department: 'dept2',
    submitStart: '2026-02-01T09:00', submitEnd: '2026-02-18T18:00',
    voteStart: '2026-02-19T09:00', voteEnd: '2026-02-26T18:00', status: 'ended',
  },
  {
    id: 'p-2026-01-d2', title: '2026年1月', department: 'dept2',
    submitStart: '2026-01-02T09:00', submitEnd: '2026-01-18T18:00',
    voteStart: '2026-01-19T09:00', voteEnd: '2026-01-26T18:00', status: 'ended',
  },
]

export const PAST_WORKS: Work[] = [
  // ── dept1 2月 ──
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i): Work => ({
    id: `d1-feb-inn-${i}`, serialNo: i, category: 'innovation', department: 'dept1',
    images: [
      { id: `d1-fi-${i}-o1`, url: img(300 + i * 10), label: '原图' },
      { id: `d1-fi-${i}-o2`, url: img(300 + i * 10 + 1), label: '原图' },
      { id: `d1-fi-${i}-a1`, url: img(300 + i * 10 + 5), label: 'AI生成' },
      { id: `d1-fi-${i}-a2`, url: img(300 + i * 10 + 6), label: 'AI生成' },
      { id: `d1-fi-${i}-a3`, url: img(300 + i * 10 + 7), label: 'AI生成' },
    ],
    coverIndex: 2,
    submitterName: ['王芳', '李明', '张伟', '刘洋', '陈静', '杨磊', '赵敏', '周杰'][i - 1],
    sku: `SKU-FEB-INN-${String(i).padStart(3, '0')}`,
    voteCount: [28, 24, 31, 19, 35, 15, 22, 17][i - 1],
    periodId: 'p-2026-02-d1',
  })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i): Work => ({
    id: `d1-feb-exc-${i}`, serialNo: i, category: 'excellence', department: 'dept1',
    images: [
      { id: `d1-fe-${i}-o1`, url: img(400 + i * 10), label: '拍摄原图' },
      { id: `d1-fe-${i}-o2`, url: img(400 + i * 10 + 1), label: '拍摄原图' },
      { id: `d1-fe-${i}-p1`, url: img(400 + i * 10 + 5), label: '美工处理' },
      { id: `d1-fe-${i}-p2`, url: img(400 + i * 10 + 6), label: '美工处理' },
      { id: `d1-fe-${i}-p3`, url: img(400 + i * 10 + 7), label: '美工处理' },
    ],
    coverIndex: 2,
    submitterName: ['孙丽', '吴强', '郑华', '冯雪', '蒋涛', '沈月', '韩飞', '曹宇', '邓超', '许晴'][i - 1],
    sku: `SKU-FEB-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [30, 22, 27, 18, 33, 12, 25, 16, 21, 19][i - 1],
    periodId: 'p-2026-02-d1',
  })),
  // ── dept1 1月 ──
  ...[1, 2, 3, 4, 5, 6, 7].map((i): Work => ({
    id: `d1-jan-inn-${i}`, serialNo: i, category: 'innovation', department: 'dept1',
    images: [
      { id: `d1-ji-${i}-o1`, url: img(500 + i * 10), label: '原图' },
      { id: `d1-ji-${i}-o2`, url: img(500 + i * 10 + 1), label: '原图' },
      { id: `d1-ji-${i}-a1`, url: img(500 + i * 10 + 5), label: 'AI生成' },
      { id: `d1-ji-${i}-a2`, url: img(500 + i * 10 + 6), label: 'AI生成' },
    ],
    coverIndex: 2,
    submitterName: ['黄海', '朱丽', '胡军', '林峰', '罗兰', '肖战', '唐艺'][i - 1],
    sku: `SKU-JAN-INN-${String(i).padStart(3, '0')}`,
    voteCount: [20, 32, 18, 26, 29, 14, 23][i - 1],
    periodId: 'p-2026-01-d1',
  })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i): Work => ({
    id: `d1-jan-exc-${i}`, serialNo: i, category: 'excellence', department: 'dept1',
    images: [
      { id: `d1-je-${i}-o1`, url: img(600 + i * 10), label: '拍摄原图' },
      { id: `d1-je-${i}-o2`, url: img(600 + i * 10 + 1), label: '拍摄原图' },
      { id: `d1-je-${i}-p1`, url: img(600 + i * 10 + 5), label: '美工处理' },
      { id: `d1-je-${i}-p2`, url: img(600 + i * 10 + 6), label: '美工处理' },
    ],
    coverIndex: 2,
    submitterName: ['方圆', '石磊', '龙飞', '贺兰', '秦风', '尤佳', '纪敏', '雷阳', '段誉'][i - 1],
    sku: `SKU-JAN-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [24, 19, 31, 15, 28, 11, 22, 17, 26][i - 1],
    periodId: 'p-2026-01-d1',
  })),
  // ── dept2 2月 ──
  ...[1, 2, 3, 4, 5, 6].map((i): Work => ({
    id: `d2-feb-inn-${i}`, serialNo: i, category: 'innovation', department: 'dept2',
    images: [
      { id: `d2-fi-${i}-o1`, url: img(900 + i * 10), label: '原图' },
      { id: `d2-fi-${i}-a1`, url: img(900 + i * 10 + 5), label: 'AI生成' },
      { id: `d2-fi-${i}-a2`, url: img(900 + i * 10 + 6), label: 'AI生成' },
    ],
    coverIndex: 1,
    submitterName: ['温一', '贾二', '路三', '岳四', '田五', '丁六'][i - 1],
    sku: `SKU-D2-FEB-INN-${String(i).padStart(3, '0')}`,
    voteCount: [25, 18, 30, 14, 22, 11][i - 1],
    periodId: 'p-2026-02-d2',
  })),
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((i): Work => ({
    id: `d2-feb-exc-${i}`, serialNo: i, category: 'excellence', department: 'dept2',
    images: [
      { id: `d2-fe-${i}-o1`, url: img(950 + i * 10), label: '拍摄原图' },
      { id: `d2-fe-${i}-p1`, url: img(950 + i * 10 + 5), label: '美工处理' },
      { id: `d2-fe-${i}-p2`, url: img(950 + i * 10 + 6), label: '美工处理' },
    ],
    coverIndex: 1,
    submitterName: ['苗一', '凤二', '花三', '仇四', '汤五', '殷六', '罗七', '毕八'][i - 1],
    sku: `SKU-D2-FEB-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [27, 20, 32, 16, 24, 13, 21, 18][i - 1],
    periodId: 'p-2026-02-d2',
  })),
  // ── dept2 1月 ──
  ...[1, 2, 3, 4, 5].map((i): Work => ({
    id: `d2-jan-inn-${i}`, serialNo: i, category: 'innovation', department: 'dept2',
    images: [
      { id: `d2-ji-${i}-o1`, url: img(1000 + i * 10), label: '原图' },
      { id: `d2-ji-${i}-a1`, url: img(1000 + i * 10 + 5), label: 'AI生成' },
      { id: `d2-ji-${i}-a2`, url: img(1000 + i * 10 + 6), label: 'AI生成' },
    ],
    coverIndex: 1,
    submitterName: ['章一', '云二', '苏三', '潘四', '葛五'][i - 1],
    sku: `SKU-D2-JAN-INN-${String(i).padStart(3, '0')}`,
    voteCount: [22, 28, 16, 25, 19][i - 1],
    periodId: 'p-2026-01-d2',
  })),
  ...[1, 2, 3, 4, 5, 6, 7].map((i): Work => ({
    id: `d2-jan-exc-${i}`, serialNo: i, category: 'excellence', department: 'dept2',
    images: [
      { id: `d2-je-${i}-o1`, url: img(1050 + i * 10), label: '拍摄原图' },
      { id: `d2-je-${i}-p1`, url: img(1050 + i * 10 + 5), label: '美工处理' },
      { id: `d2-je-${i}-p2`, url: img(1050 + i * 10 + 6), label: '美工处理' },
    ],
    coverIndex: 1,
    submitterName: ['奚一', '水二', '窦三', '章四', '魏五', '庄六', '严七'][i - 1],
    sku: `SKU-D2-JAN-EXC-${String(i).padStart(3, '0')}`,
    voteCount: [26, 21, 29, 14, 23, 17, 20][i - 1],
    periodId: 'p-2026-01-d2',
  })),
]

export const MOCK_USER = {
  id: 'user-001',
  name: '当前用户',
}

export const MOCK_USER_VOTES: UserVoteState = {
  innovation: ['d1-inn-3'],
  excellence: ['d1-exc-1', 'd1-exc-7'],
}
