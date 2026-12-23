// Run: node apply-frame-fix.js src/Home/CreateScreen.tsx
const fs = require('fs');
const file = process.argv[2];
if (!file) throw new Error('Please pass the path to CreateScreen.tsx');
const original = fs.readFileSync(file, 'utf8');
const eol = original.includes('\r\n') ? '\r\n' : '\n';
let code = original.replace(/\r\n/g, '\n');
// Make all messages and comments in CreateScreen English
code = code
    .replace(/const buildShareMessage = \(\) =>\s*`[^`]*`;/, 'const buildShareMessage = () =>\n  `This post was made with ${APP_NAME}. Download the app: ${APP_DOWNLOAD_URL}`;')
    .replace(/(Alert\.alert\('No image', )'[^']*'/, "$1'Please select an image or template first.'")
    .replace(/(Alert\.alert\('Crop failed', )'[^']*'/, "$1'Could not crop the image. Please try again.'")
    .replace(/[ \t]*\/\/[^\n]*[\u0A80-\u0AFF][^\n]*/g, ''); // removes non-English comments

function save() {
    if (!fs.existsSync(file + '.backup')) fs.writeFileSync(file + '.backup', original);
    fs.writeFileSync(file, code.replace(/\n/g, eol));
}
if (code.includes('FRAME_FOOTER_TOP')) { save(); console.log('Frame fix was already applied. Text updated.'); process.exit(0); }

// ignore whitespace differences
const rx = (s, flags) => new RegExp(s.trim().split(/\s+/).map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), flags);
function edit(name, find, make, count = 1) {
    const found = (code.match(rx(find, 'g')) || []).length;
    if (found !== count) throw new Error(`"${name}" did not match the code (${found} found). The file was not changed.`);
    code = code.replace(rx(find, 'g'), m => make(m));
}

edit('footer map', 'const DEFAULT_CANVAS_ASPECT = 0.8;', m => m + `

// Where each frame footer starts (% of height)
const FRAME_FOOTER_TOP: Record<string, number> = {
  'business-red-diagonal': 80, 'business-modern-04': 82,
  'business-yellow-blue-footer': 79, 'business-green-red-footer': 78,
  'business-gold-footer': 88, 'business-blue-contact': 83,
  'business-modern-09': 87, 'business-modern-10': 88,
  'business-black-contact': 88, 'business-teal-geometric': 85,
  'business-teal-wave': 84, 'business-purple-gold': 88,
  'business-cyan-navy': 88, 'business-maroon-gold': 87.5,
  'business-indigo-coral': 89, 'business-emerald-pill': 88,
  'business-amber-curve': 85, 'business-rose-diagonal': 80,
  'business-sky-tab': 84, 'business-bronze-ribbon': 88,
  'business-violet-silver': 88, 'business-forest-lime': 88,
  'business-steel-orange': 88, 'business-crimson-chevron': 87.5,
  'business-midnight-teal': 87,
};`);

edit('frame color state', `const [editingFrameField, setEditingFrameField] =
    useState<EditableFrameField | null>(null);`, m => m + `
  const [frameColors, setFrameColors] = useState<{ accent?: string; secondary?: string }>({});`);

edit('local template size', 'const cropTargetImage = posterImage || templateUri;', m => m + `

  useEffect(() => {
    if (typeof templateImage === 'number' && !manualAspectRef.current) {
      const size = Image.resolveAssetSource(templateImage);
      setCanvasAspect(size.width / size.height);
    }
  }, [templateImage]);`);

edit('canvas size', `const maxCanvasW = Math.min(width - 44, 420);
  const maxCanvasH = Math.min(height * 0.36, 320);
  let posterWidth = maxCanvasW;
  let posterHeight = posterWidth / canvasAspect;
  if (posterHeight > maxCanvasH) {
    posterHeight = maxCanvasH;
    posterWidth = posterHeight * canvasAspect;
  }`, () => `// Video export builds its overlay separately, so video keeps the old layout
  const isVideoTemplate = currentTemplate?.mediaType === 'video' && !posterImage;
  const contentPart =
    frame && !isVideoTemplate ? (FRAME_FOOTER_TOP[frame.id] ?? 80) / 100 : 1;
  const maxCanvasW = Math.min(width - 44, 420);
  const maxCanvasH = Math.min(height * 0.4, 360);
  let posterWidth = maxCanvasW;
  let posterHeight = posterWidth / canvasAspect / contentPart;
  if (posterHeight > maxCanvasH) {
    posterHeight = maxCanvasH;
    posterWidth = posterHeight * canvasAspect * contentPart;
  }
  const contentHeight = posterHeight * contentPart;`);

edit('template area start', '{backgroundImage != null && (', m =>
    `<View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: contentHeight, overflow: 'hidden' }}>
          ` + m);
edit('template area end', '<ViewShot ref={overlayShot}', m => `</View>

          ` + m);
edit('no template cut', 'blurRadius={GLASS_BLUR} resizeMode="cover"', m => m.replace('"cover"', '"contain"'));
edit('layer height', 'height={posterHeight}', () => 'height={contentHeight}', 3);
edit('frame colors', '<ArtisticFrameCanvas frame={frame}', m => m.replace('{frame}', '{{ ...frame, ...frameColors }}'));
edit('reset colors', 'setFrame(item); setEditingFrameField(null);', m => m + `
    setFrameColors({});`);

edit('edit buttons', '<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.frameThumbScroll}', m =>
    `{frame && (
                <>
                  <View style={styles.frameToolbarRow}>
                    {(Object.keys(FRAME_FIELD_LABELS) as EditableFrameField[]).map(field => (
                      <Pressable key={field} style={styles.frameActionBtn} onPress={() => setEditingFrameField(field)}>
                        <Icon name="create-outline" size={12} color={colors.text} />
                        <Text style={styles.frameActionText}>{FRAME_FIELD_LABELS[field]}</Text>
                      </Pressable>
                    ))}
                  </View>
                  {(['accent', 'secondary'] as const).map(key => (
                    <View key={key} style={styles.colorPaletteGrid}>
                      <Text style={styles.sectionLabel}>{key === 'accent' ? 'Color 1' : 'Color 2'}</Text>
                      {['#DC2626', '#EA580C', '#F59E0B', '#16A34A', '#2563EB', '#7C3AED', '#EC4899', '#111827'].map(c => (
                        <Pressable
                          key={c}
                          onPress={() => setFrameColors(prev => ({ ...prev, [key]: c }))}
                          style={[styles.colorSwatch, { backgroundColor: c }, frameColors[key] === c && styles.colorSwatchSelected]}
                        />
                      ))}
                    </View>
                  ))}
                </>
              )}

              ` + m);

save();
console.log('Fix applied. Backup:', file + '.backup');