export type Scene02Speaker =
  | 'officer'
  | 'soldier'
  | 'injured-soldier'
  | 'radio-operator'
  | 'salah'

export type Scene02DialogueLine = {
  id: string
  speaker: Scene02Speaker
  arabic: string
  english: string
  durationMs: number
  fictional: true
}

function line(
  id: string,
  speaker: Scene02Speaker,
  arabic: string,
  english: string,
  durationMs = 1800,
): Scene02DialogueLine {
  return { id, speaker, arabic, english, durationMs, fictional: true }
}

export const SCENE02_FIRST_STRIKE_DIALOGUE = {
  aircraftApproach: [
    line('CH01_SC02_DLG_021', 'soldier', 'صوت المحركات بيقرب... بصوا فوق!', 'The engines are getting closer... look up!', 1500),
  ],
  attackReaction: [
    line('CH01_SC02_DLG_022', 'soldier', 'في دخان عند الطائرات!', 'There is smoke near the aircraft!'),
    line('CH01_SC02_DLG_023', 'officer', 'ارجعوا لمبنى العمليات. لسه في ناس جوه!', 'Return to the operations building. People are still inside!'),
  ],
  firstImpact: [
    line('CH01_SC02_DLG_001', 'soldier', 'إيه الصوت ده؟', 'What was that sound?'),
    line('CH01_SC02_DLG_002', 'soldier', 'انبطحوا! انبطحوا!', 'Get down! Get down!'),
    line('CH01_SC02_DLG_003', 'officer', 'ابعدوا عن الشبابيك!', 'Move away from the windows!'),
  ],
  helpInjured: [
    line('CH01_SC02_DLG_004', 'injured-soldier', 'يا أخي... ساعدني أقوم.', 'Brother... help me get up.'),
    line('CH01_SC02_DLG_005', 'salah', 'استند عليّ. بالراحة.', 'Lean on me. Easy.'),
    line('CH01_SC02_DLG_006', 'soldier', 'خد بالك من رجله!', 'Watch his leg!'),
    line('CH01_SC02_DLG_007', 'injured-soldier', 'أنا كويس... كملوا، متستناش.', "I'm alright... keep going, don't wait."),
    line('CH01_SC02_DLG_008', 'salah', 'هنطلعك الأول.', "We'll get you to safety first."),
  ],
  communications: [
    line('CH01_SC02_DLG_009', 'radio-operator', 'مش سامعك... عيد الإشارة.', "I can't hear you... repeat the signal."),
    line('CH01_SC02_DLG_010', 'soldier', 'وصل أي بلاغ من بره؟', 'Has any message come in from outside?'),
    line('CH01_SC02_DLG_011', 'radio-operator', 'الإرسال مش واضح.', 'The transmission is unclear.'),
    line('CH01_SC02_DLG_012', 'officer', 'حاول مرة تانية. لازم نعرف إيه اللي بيحصل.', 'Try again. We need to know what is happening.'),
  ],
  regroup: [
    line('CH01_SC02_DLG_013', 'soldier', 'إنت كويس؟', 'Are you alright?'),
    line('CH01_SC02_DLG_014', 'salah', 'أيوه. إنتوا مين معاكم؟', 'Yes. Who is with you?'),
    line('CH01_SC02_DLG_015', 'soldier', 'لسه بنحاول نجمع الناس.', "We're still trying to gather everyone."),
    line('CH01_SC02_DLG_016', 'officer', 'خليكم قريبين من بعض. محدش يتحرك لوحده.', 'Stay close together. Nobody moves alone.'),
    line('CH01_SC02_DLG_017', 'soldier', 'نعمل إيه دلوقتي؟', 'What do we do now?'),
    line('CH01_SC02_DLG_018', 'officer', 'مفيش أوامر واضحة لسه.', 'There are no clear orders yet.'),
  ],
  radioOptional: [
    line('CH01_SC02_DLG_019', 'radio-operator', 'مش سامعك... عيد الإشارة.', "I can't hear you... repeat the signal."),
    line('CH01_SC02_DLG_020', 'radio-operator', 'الإرسال مش واضح.', 'The transmission is unclear.'),
  ],
} as const satisfies Record<string, readonly Scene02DialogueLine[]>
