export type Scene01OperationsSpeaker = 'duty-officer' | 'salah' | 'young-airman'

export type Scene01OperationsDialogueLine = {
  id: string
  speaker: Scene01OperationsSpeaker
  arabic: string
  english: string
  trigger: string
  durationMs: number
  voiceAsset: null
  animationCue: 'talk' | 'listen' | 'react' | 'none'
  mandatory: boolean
  replay: 'once'
  priority: 'critical' | 'optional'
  fictional: true
}

function line(
  id: string,
  speaker: Scene01OperationsSpeaker,
  arabic: string,
  english: string,
  trigger: string,
  mandatory: boolean,
  priority: 'critical' | 'optional' = 'critical',
  animationCue: Scene01OperationsDialogueLine['animationCue'] = 'talk',
): Scene01OperationsDialogueLine {
  return {
    id,
    speaker,
    arabic,
    english,
    trigger,
    durationMs: Math.max(2200, arabic.length * 82),
    voiceAsset: null,
    animationCue,
    mandatory,
    replay: 'once',
    priority,
    fictional: true,
  }
}

export const SCENE01_OPERATIONS_DIALOGUE = {
  introduction: [
    line('CH01_SC01_DLG_001', 'duty-officer', 'صباح الخير يا صلاح.', 'Good morning, Salah.', 'First interaction with the duty officer.', true),
    line('CH01_SC01_DLG_002', 'salah', 'صباح النور.', 'Good morning.', 'Reply to the duty officer greeting.', true),
    line('CH01_SC01_DLG_003', 'duty-officer', 'كنت مستنيك. شوف الورق اللي على المكتب، فيه شوية تعليمات محتاجين نراجعها.', 'I was expecting you. Look over the papers on the desk; there are a few instructions to review.', 'The duty officer gives the morning task.', true),
    line('CH01_SC01_DLG_004', 'salah', 'حاضر. في حاجة جديدة؟', 'Understood. Anything new?', 'Salah asks about the situation.', true),
    line('CH01_SC01_DLG_005', 'duty-officer', 'لحد دلوقتي، مفيش حاجة مختلفة عن المعتاد. بس خليك قريب من المكتب.', 'So far, nothing out of the ordinary. Stay near the desk.', 'The duty officer describes a routine morning.', true, 'critical', 'listen'),
  ],
  airman: [
    line('CH01_SC01_DLG_006', 'young-airman', 'يا فندم، حضرتك كنت طالب كشف الحركة؟', 'Sir, did you ask for the movement sheet?', 'Optional conversation with the young airman.', false, 'optional'),
    line('CH01_SC01_DLG_007', 'salah', 'أيوه. حطيه هنا.', 'Yes. Put it here.', 'Salah answers the young airman.', false, 'optional'),
    line('CH01_SC01_DLG_008', 'young-airman', 'اتفضل يا فندم.', 'Here you are, sir.', 'The young airman hands over the sheet.', false, 'optional'),
  ],
  telephone: [
    line('CH01_SC01_DLG_009', 'duty-officer', 'أيوه... عمليات المطار.', 'Yes... airport operations.', 'The duty officer answers the ringing telephone.', true),
    line('CH01_SC01_DLG_010', 'duty-officer', 'إمتى؟', 'When?', 'The duty officer listens to the caller.', true, 'critical', 'listen'),
    line('CH01_SC01_DLG_011', 'duty-officer', 'تمام. هنبلغ المسؤولين فورًا.', 'Understood. We will notify the responsible officers immediately.', 'The fictional call ends.', true),
    line('CH01_SC01_DLG_012', 'salah', 'في إيه؟', 'What is it?', 'Salah asks what happened.', true),
    line('CH01_SC01_DLG_013', 'duty-officer', 'في بلاغ عن هجوم جوي. استنى التعليمات.', 'There is a report of an air attack. Wait for instructions.', 'The duty officer shares incomplete information.', true, 'critical', 'listen'),
    line('CH01_SC01_DLG_014', 'salah', 'هجوم على المطار؟', 'An attack on the airfield?', 'Salah asks for clarification.', true),
    line('CH01_SC01_DLG_015', 'duty-officer', 'لسه بنحاول نعرف الصورة كاملة.', 'We are still trying to understand the full situation.', 'The duty officer emphasizes uncertainty.', true, 'critical', 'listen'),
    line('CH01_SC01_DLG_016', 'young-airman', 'يا فندم! الصوت ده كان قريب!', 'Sir! That sound was close!', 'The young airman reacts to the distant disturbance.', true, 'critical', 'react'),
    line('CH01_SC01_DLG_017', 'duty-officer', 'كل واحد يلتزم مكانه! محدش يتحرك من غير تعليمات.', 'Everyone stay where you are. No one moves without instructions.', 'The duty officer tries to maintain order.', true, 'critical', 'react'),
  ],
  assignment: [
    line('CH01_SC01_DLG_018', 'duty-officer', 'صلاح، محتاجك تروح للممر وتشوف إذا كان فيه حد محتاج مساعدة. وخليك مستعد لأي تعليمات جديدة.', 'Salah, go to the corridor and see if anyone needs help. Stay ready for further instructions.', 'The duty officer gives the first human-scale assignment.', true),
    line('CH01_SC01_DLG_019', 'salah', 'حاضر.', 'Understood.', 'Salah accepts the assignment.', true),
    line('CH01_SC01_DLG_020', 'duty-officer', 'وخلي بالك... إحنا لسه مش عارفين حجم اللي بيحصل.', 'And be careful... we still do not know the scale of what is happening.', 'The duty officer reiterates the uncertainty.', true, 'critical', 'listen'),
  ],
  ending: [
    line('CH01_SC01_DLG_021', 'young-airman', 'يا فندم... هو إحنا دخلنا الحرب؟', 'Sir... are we at war now?', 'The young airman asks at the corridor exit.', true),
    line('CH01_SC01_DLG_022', 'salah', 'مش عارف. بس واضح إن اليوم ده مش هيكون عادي.', 'I do not know. But it is clear this will not be an ordinary day.', 'Salah answers before the scene ends.', true, 'critical', 'listen'),
  ],
  inspectPaperwork: [
    line('CH01_SC01_DLG_023', 'salah', 'يوم عادي...', 'An ordinary day...', 'One-time inspection of clearly fictional desk papers.', false, 'optional', 'none'),
  ],
  inspectMap: [
    line('CH01_SC01_DLG_024', 'salah', 'سيناء...', 'Sinai...', 'One-time inspection of the schematic map.', false, 'optional', 'none'),
  ],
} satisfies Record<string, readonly Scene01OperationsDialogueLine[]>

export const SCENE01_OPERATIONS_INSPECTION_LINES: Record<
  'paperwork' | 'map',
  readonly Scene01OperationsDialogueLine[]
> = {
  paperwork: SCENE01_OPERATIONS_DIALOGUE.inspectPaperwork,
  map: SCENE01_OPERATIONS_DIALOGUE.inspectMap,
}
