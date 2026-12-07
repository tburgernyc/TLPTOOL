import type { RwsCard, Suit } from './types.js';

/**
 * All 78 Rider-Waite-Smith cards, authored card by card from the 1909 Pamela Colman Smith art.
 * Directions ("left"/"right") are the VIEWER's left/right with the card upright.
 * gazeConfidence 'check' marks poses whose side should not be stated on camera until spot-checked
 * against a physical deck.
 */

type MajorInput = Omit<RwsCard, 'arcana' | 'suit' | 'id'>;
type MinorInput = Omit<RwsCard, 'arcana' | 'suit' | 'id' | 'name' | 'number'>;

const major = (c: MajorInput): RwsCard => ({ ...c, id: `major-${c.number}`, arcana: 'Major', suit: null });

const RANK_NAMES = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'] as const;

const minor = (suit: Suit, number: number, c: MinorInput): RwsCard => ({
  ...c,
  id: `${suit.toLowerCase()}-${number}`,
  name: `${RANK_NAMES[number]} of ${suit}`,
  number,
  arcana: 'Minor',
  suit
});

const MAJORS: RwsCard[] = [
  major({
    number: 0, name: 'The Fool', spokenAliases: [],
    upright: 'A leap of faith, a fresh start with no script, trusting the road before you can see it.',
    reversed: 'Reckless timing, or freezing at the edge because the jump feels too exposed.',
    gaze: 'upward', gazeConfidence: 'high', gazeNote: 'He steps toward the cliff edge with his chin lifted to the sky, not looking down.',
    animals: ['small white dog'], sunflowers: false,
    natureSymbols: ['cliff edge', 'white rose', 'bright sun', 'snowy mountains', 'yellow sky'],
    visualNotes: 'A young traveler in a flowered tunic carries a bundle on a staff and a white rose, one foot from the cliff edge, a white dog jumping at his heels.'
  }),
  major({
    number: 1, name: 'The Magician', spokenAliases: [],
    upright: 'Focused will, using every tool you already have to make it real.',
    reversed: 'Scattered energy, manipulation, or talent sitting unused.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'He faces us directly, one hand raising a wand to the sky and the other pointing to the earth.',
    animals: [], sunflowers: false,
    natureSymbols: ['red roses', 'white lilies', 'garden arbor', 'yellow sky'],
    visualNotes: 'Infinity sign over his head, a snake belt biting its tail, and a cup, pentacle, sword and wand laid out on the table in front of him.'
  }),
  major({
    number: 2, name: 'The High Priestess', spokenAliases: ['priestess'],
    upright: 'Quiet knowing, intuition, letting the truth surface instead of forcing it.',
    reversed: 'Ignoring your gut, secrets pressing for air, too much outside noise.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'She sits still and faces us head on, calm and unreadable.',
    animals: [], sunflowers: false,
    natureSymbols: ['crescent moon at her feet', 'pomegranate veil', 'water behind the veil', 'black and white pillars'],
    visualNotes: 'She sits between the black pillar B and the white pillar J, holding a scroll marked TORA, a veil of pomegranates hung behind her.'
  }),
  major({
    number: 3, name: 'The Empress', spokenAliases: [],
    upright: 'Abundance, nurture, sensual comfort, things growing because they are cared for.',
    reversed: 'Over-giving until you are empty, creative block, neglecting your own needs.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'She lounges on cushions and looks out toward us, relaxed and open.',
    animals: [], sunflowers: false,
    natureSymbols: ['ripe wheat', 'waterfall', 'cypress trees', 'pomegranate gown', 'crown of twelve stars'],
    visualNotes: 'A heart-shaped shield with the Venus symbol rests beside her; a waterfall pours into a stream behind her and wheat ripens at her feet.'
  }),
  major({
    number: 4, name: 'The Emperor', spokenAliases: [],
    upright: 'Structure, boundaries, leadership, building something that lasts.',
    reversed: 'Control issues, rigidity, or no backbone where structure is needed.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'He sits square on his throne and stares straight out at us.',
    animals: ['four ram heads carved on the throne'], sunflowers: false,
    natureSymbols: ['bare orange mountains', 'thin stream'],
    visualNotes: 'Armor under his red robe, an ankh scepter in his right hand and a golden orb in his left, a stone throne carved with rams.'
  }),
  major({
    number: 5, name: 'The Hierophant', spokenAliases: ['pope'],
    upright: 'Tradition, teachers, shared values, learning the rules before you rewrite them.',
    reversed: 'Outgrowing dogma, questioning the institution, writing your own code.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'He faces us with a hand raised in blessing while two followers kneel with their backs to us.',
    animals: [], sunflowers: false,
    natureSymbols: ['grey stone pillars'],
    visualNotes: 'A triple crown and triple cross; two crossed keys lie at his feet in front of two tonsured acolytes, one in roses and one in lilies.'
  }),
  major({
    number: 6, name: 'The Lovers', spokenAliases: [],
    upright: 'A real bond, alignment of values, a choice made with your whole heart.',
    reversed: 'Misalignment, an inner split, avoiding the decision that would define you.',
    gaze: 'upward', gazeConfidence: 'high', gazeNote: 'The man looks at the woman, and the woman looks up past him to the angel.',
    animals: ['serpent coiled in the apple tree'], sunflowers: false,
    natureSymbols: ['apple tree', 'tree of twelve flames', 'tall mountain between them', 'blazing sun'],
    visualNotes: 'The angel Raphael spreads its arms over a nude man and woman; the woman stands by the apple tree with the snake, the man by the tree of flames.'
  }),
  major({
    number: 7, name: 'The Chariot', spokenAliases: [],
    upright: 'Drive, discipline, steering opposite forces in one direction.',
    reversed: 'Pulled two ways at once, forcing it, losing the steering wheel.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'The charioteer rides straight at us with a steady stare.',
    animals: ['black sphinx', 'white sphinx'], sunflowers: false,
    natureSymbols: ['walled city behind', 'river', 'star canopy'],
    visualNotes: 'No reins: the sphinxes sit pulling in slightly different directions and he holds them together by will alone, a wand in his hand.'
  }),
  major({
    number: 8, name: 'Strength', spokenAliases: ['fortitude'],
    upright: 'Quiet power, patience, taming big emotion with gentleness instead of force.',
    reversed: 'Self-doubt, a short fuse, running on empty.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'She bends her head down over the lion, eyes on him, totally calm.',
    animals: ['lion'], sunflowers: false,
    natureSymbols: ['flower garland', 'blue mountain', 'open field', 'infinity sign'],
    visualNotes: 'A woman in white with a crown and belt of flowers gently closes a red lion\'s jaws; the lion licks her hand rather than fighting.'
  }),
  major({
    number: 9, name: 'The Hermit', spokenAliases: [],
    upright: 'Solitude on purpose, inner guidance, stepping back to see clearly.',
    reversed: 'Isolation turning into avoidance, loneliness, refusing help.',
    gaze: 'toward-viewer-left', gazeConfidence: 'high', gazeNote: 'He stands facing our left with his head bowed, lantern raised.',
    animals: [], sunflowers: false,
    natureSymbols: ['snowy mountain peak', 'grey sky'],
    visualNotes: 'An old man in a grey cloak holds a lantern with a six-pointed star in it and leans on a long staff, alone on a summit.'
  }),
  major({
    number: 10, name: 'Wheel of Fortune', spokenAliases: ['the wheel of fortune', 'wheel of fortune'],
    upright: 'A turning cycle, timing, luck shifting your way, riding momentum.',
    reversed: 'Resisting a turn you cannot stop, stuck in a loop, a bumpy transition.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No human figure; the wheel itself is the focus.',
    animals: ['sphinx with a sword on top', 'snake sliding down', 'jackal-headed Anubis rising', 'eagle', 'lion', 'bull', 'angel in the corners'], sunflowers: false,
    natureSymbols: ['clouds', 'blue sky'],
    visualNotes: 'A wheel lettered TARO and Hebrew YHVH with alchemical symbols, and the four winged creatures in the corners each reading a book.'
  }),
  major({
    number: 11, name: 'Justice', spokenAliases: [],
    upright: 'Accountability, facts, fair trade-offs, cause and effect.',
    reversed: 'One-sided judgment, dodging accountability, justice delayed.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'She looks straight at us, perfectly upright.',
    animals: [], sunflowers: false,
    natureSymbols: ['grey pillars', 'purple veil', 'yellow sky'],
    visualNotes: 'She raises an upright double-edged sword in her right hand and holds balanced scales in her left; one white shoe peeks from her robe.'
  }),
  major({
    number: 12, name: 'The Hanged Man', spokenAliases: ['hanged man', 'hang man', 'hangman'],
    upright: 'A sacred pause, surrender, seeing it from a new angle.',
    reversed: 'Stalling out of fear, martyrdom, spinning without shifting.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'Upside down, his calm face looks out at us with a glowing halo.',
    animals: [], sunflowers: false,
    natureSymbols: ['living T-shaped tree with leaves'],
    visualNotes: 'He hangs by his right foot, the left leg crossed behind to make a figure 4, hands behind his back, face peaceful.'
  }),
  major({
    number: 13, name: 'Death', spokenAliases: [],
    upright: 'A clean ending, closure, clearing ground for what is next.',
    reversed: 'Clinging to what is already over, dragging a transition out.',
    gaze: 'toward-viewer-left', gazeConfidence: 'check', gazeNote: 'A skeleton knight rides forward while a king falls, a bishop pleads, a maiden turns her face away, and a child looks up at him.',
    animals: ['white horse'], sunflowers: false,
    natureSymbols: ['sun rising between two towers', 'river with a boat', 'black banner with a white rose'],
    visualNotes: 'Skeleton in black armor on a white horse carrying a black flag with a five-petal white rose; everyone reacts differently to the same ending.'
  }),
  major({
    number: 14, name: 'Temperance', spokenAliases: [],
    upright: 'Balance, patience, blending opposites into something sustainable.',
    reversed: 'Extremes, impatience, overdoing it and swinging back.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'The angel looks down at the water flowing between the two cups.',
    animals: [], sunflowers: false,
    natureSymbols: ['yellow irises', 'pool of water', 'path to mountains', 'crown of light on the horizon'],
    visualNotes: 'A winged angel with one foot on land and one in the water pours liquid between two cups, a triangle in a square on the chest.'
  }),
  major({
    number: 15, name: 'The Devil', spokenAliases: [],
    upright: 'Attachments, temptation, patterns that feel tighter than they really are.',
    reversed: 'Loosening the chains, waking up to the dynamic, taking your power back.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'The Devil stares out at us while the chained pair below stand facing outward.',
    animals: ['goat-horned figure with bat wings', 'two chained figures with horns and tails'], sunflowers: false,
    natureSymbols: ['black background', 'grapes on the woman\'s tail', 'flame on the man\'s tail'],
    visualNotes: 'An inverted pentagram on his brow and a torch held downward; the chains around the couple\'s necks are loose enough to slip off.'
  }),
  major({
    number: 16, name: 'The Tower', spokenAliases: [],
    upright: 'Sudden truth, disruption, a shaky structure coming down fast.',
    reversed: 'Bracing against needed change, a smaller internal shake-up, delaying the fall.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'Two people fall headfirst; nobody is looking anywhere but down.',
    animals: [], sunflowers: false,
    natureSymbols: ['lightning bolt', 'rocky peak', 'black sky', 'falling flames'],
    visualNotes: 'Lightning blasts the crown off a grey tower, fire bursts from the windows and two figures fall through twenty-two falling sparks.'
  }),
  major({
    number: 17, name: 'The Star', spokenAliases: [],
    upright: 'Renewal, hope after the storm, healing, quiet faith.',
    reversed: 'Discouragement, losing faith in the long game, disconnection.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'She kneels and looks down at the water she is pouring.',
    animals: ['ibis bird perched in a tree'], sunflowers: false,
    natureSymbols: ['large eight-pointed star', 'seven small stars', 'pool', 'green land', 'tree on a hill'],
    visualNotes: 'A nude woman, one knee on land and one foot on the water, pours one jug into the pool and one onto the earth.'
  }),
  major({
    number: 18, name: 'The Moon', spokenAliases: [],
    upright: 'Uncertainty, dreams, intuition, moving through fog before the full picture shows.',
    reversed: 'Fog lifting, a hidden thing exposed, anxiety settling down.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No human figure; the dog and the wolf both howl up at the moon.',
    animals: ['dog', 'wolf', 'crayfish crawling out of the pool'], sunflowers: false,
    natureSymbols: ['moon with a face', 'falling dew drops', 'two towers', 'winding path', 'pool'],
    visualNotes: 'A path runs from the pool between the dog and wolf, past two towers, into distant hills under a sun-and-moon face.'
  }),
  major({
    number: 19, name: 'The Sun', spokenAliases: [],
    upright: 'Joy, clarity, success, everything out in the open.',
    reversed: 'A cloudy day, delayed recognition, joy you are not letting in.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'A naked child on a horse faces us with arms spread wide.',
    animals: ['white horse'], sunflowers: true,
    natureSymbols: ['four sunflowers over a grey wall', 'huge sun with a face', 'red banner'],
    visualNotes: 'A child with a feather in their hair rides a white horse bareback, carrying a big red banner in front of a garden wall lined with sunflowers.'
  }),
  major({
    number: 20, name: 'Judgement', spokenAliases: ['judgment'],
    upright: 'A wake-up call, reckoning, answering your calling, rising out of the old story.',
    reversed: 'Self-doubt, ignoring the call, harsh self-judgment.',
    gaze: 'upward', gazeConfidence: 'high', gazeNote: 'The man, woman and child lift their faces and arms up to the angel.',
    animals: [], sunflowers: false,
    natureSymbols: ['icy blue mountains', 'water', 'open coffins', 'clouds'],
    visualNotes: 'The angel Gabriel blows a trumpet hung with a red-cross banner while grey figures rise from coffins floating on the water.'
  }),
  major({
    number: 21, name: 'The World', spokenAliases: [],
    upright: 'Completion, full circle, wholeness, stepping onto a bigger stage.',
    reversed: 'Loose ends right before the finish, feeling incomplete, a shortcut that costs you.',
    gaze: 'toward-viewer-left', gazeConfidence: 'check', gazeNote: 'The dancer turns her head to one side mid-step inside the wreath.',
    animals: ['eagle', 'lion', 'bull', 'angel in the corners'], sunflowers: false,
    natureSymbols: ['laurel wreath tied with red ribbons', 'clouds', 'blue sky'],
    visualNotes: 'A dancer wrapped in a purple sash holds a wand in each hand inside an oval wreath, the four living creatures watching from the corners.'
  })
];

const WANDS: RwsCard[] = [
  minor('Wands', 1, {
    spokenAliases: [],
    upright: 'A spark of inspiration, a bold new start, the green light.',
    reversed: 'Delays, lost motivation, an idea you keep not starting.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; a hand grips the wand from the cloud.',
    animals: [], sunflowers: false,
    natureSymbols: ['sprouting wand with falling leaves', 'castle on a hill', 'river', 'trees'],
    visualNotes: 'A hand reaches from a cloud holding a living wand that is still sprouting leaves, some of them falling like sparks.'
  }),
  minor('Wands', 2, {
    spokenAliases: [],
    upright: 'Planning, a bigger vision, deciding whether to stay safe or go global.',
    reversed: 'Fear of the unknown, playing small, planning without moving.',
    gaze: 'away-from-viewer', gazeConfidence: 'check', gazeNote: 'He stands on the castle wall looking out over the land, holding a small globe.',
    animals: [], sunflowers: false,
    natureSymbols: ['sea', 'fields', 'mountains', 'rose and lily cross on the wall'],
    visualNotes: 'A man in a red cap holds a globe in one hand and a wand in the other while a second wand is bolted to the battlement.'
  }),
  minor('Wands', 3, {
    spokenAliases: [],
    upright: 'Expansion, waiting for your ships to come in, seeing further ahead.',
    reversed: 'Delays, plans that are bigger than the follow-through, frustration with the wait.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'His back is to us as he looks out over the sea at the ships.',
    animals: [], sunflowers: false,
    natureSymbols: ['golden sea', 'ships sailing', 'distant mountains', 'cliff top'],
    visualNotes: 'A man stands on a cliff edge with three wands planted around him, watching trade ships cross a glowing sea.'
  }),
  minor('Wands', 4, {
    spokenAliases: [],
    upright: 'Celebration, homecoming, a milestone, community and stability.',
    reversed: 'Tension at home, a celebration that feels hollow, not feeling welcome.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'Two women come toward us waving bouquets over their heads.',
    animals: [], sunflowers: false,
    natureSymbols: ['garland of flowers and fruit', 'castle', 'bright yellow sky'],
    visualNotes: 'Four wands hold up a garland like a wedding canopy while two women in garlands celebrate in front of a castle and crowd.'
  }),
  minor('Wands', 5, {
    spokenAliases: [],
    upright: 'Competition, friction, everybody talking and nobody listening.',
    reversed: 'Avoiding conflict, calling a truce, the fight finally cooling down.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'Five young men swing wands every which way, nobody facing the same direction.',
    animals: [], sunflowers: false,
    natureSymbols: ['uneven ground', 'open sky'],
    visualNotes: 'Five young men in mismatched clothes clash wands in what looks more like a scuffle or a game than a real battle.'
  }),
  minor('Wands', 6, {
    spokenAliases: [],
    upright: 'Victory, public recognition, coming home a winner.',
    reversed: 'Ego, fear of failure, recognition that does not come or does not last.',
    gaze: 'toward-viewer-right', gazeConfidence: 'check', gazeNote: 'The rider sits tall looking ahead as the crowd walks alongside him.',
    animals: ['white horse in a green caparison'], sunflowers: false,
    natureSymbols: ['laurel wreath on his wand', 'wreath on his head'],
    visualNotes: 'A crowned rider on a white horse carries a wand tied with a victory wreath while people on foot raise their wands with him.'
  }),
  minor('Wands', 7, {
    spokenAliases: [],
    upright: 'Standing your ground, defending what you built, holding the high ground.',
    reversed: 'Worn out from defending, giving in, overwhelm.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'He looks down at the six wands coming up at him from below.',
    animals: [], sunflowers: false,
    natureSymbols: ['hilltop', 'green ground', 'grey-blue sky'],
    visualNotes: 'A man on higher ground swings one wand against six rising from below; he is wearing two different shoes, like he rushed out the door.'
  }),
  minor('Wands', 8, {
    spokenAliases: [],
    upright: 'Speed, news arriving, things moving fast and all at once.',
    reversed: 'Delays, crossed wires, rushing and landing nowhere.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; eight wands fly through the air on a diagonal.',
    animals: [], sunflowers: false,
    natureSymbols: ['open sky', 'river', 'green hills', 'house on a hill'],
    visualNotes: 'Eight budding wands fly in parallel across a clear sky, angled down toward the ground like they are about to land.'
  }),
  minor('Wands', 9, {
    spokenAliases: [],
    upright: 'Resilience, guarded but still standing, one last push.',
    reversed: 'Exhaustion, paranoia, defenses up so high nobody can get in.',
    gaze: 'toward-viewer-right', gazeConfidence: 'check', gazeNote: 'He glances sideways, wary, gripping his wand.',
    animals: [], sunflowers: false,
    natureSymbols: ['green hills', 'eight wands standing like a fence'],
    visualNotes: 'A man with a bandaged head leans on one wand in front of a wall of eight others, tired but on guard.'
  }),
  minor('Wands', 10, {
    spokenAliases: [],
    upright: 'Burden, carrying too much, responsibility right before the finish line.',
    reversed: 'Putting the load down, delegating, or collapsing under it.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'His face is buried in the bundle of wands; he cannot see where he is going.',
    animals: [], sunflowers: false,
    natureSymbols: ['plowed fields', 'trees', 'house in the distance'],
    visualNotes: 'A man hunches forward hugging ten heavy wands and trudges toward a town, the home in sight but the load blocking his view.'
  }),
  minor('Wands', 11, {
    spokenAliases: [],
    upright: 'Enthusiasm, a new passion, exciting news, the explorer energy.',
    reversed: 'Hot then cold, all talk, ideas without follow-through.',
    gaze: 'upward', gazeConfidence: 'high', gazeNote: 'He looks up the length of his wand, curious about where it leads.',
    animals: ['salamanders printed on his tunic'], sunflowers: false,
    natureSymbols: ['desert', 'three pyramids', 'feather in his hat'],
    visualNotes: 'A young man in a feathered hat stands in the desert holding a wand taller than he is, studying the sprouting top.'
  }),
  minor('Wands', 12, {
    spokenAliases: [],
    upright: 'Passion in motion, bold action, charging after what you want.',
    reversed: 'Impulsive, all gas no brakes, burning out, unreliable.',
    gaze: 'toward-viewer-left', gazeConfidence: 'check', gazeNote: 'The knight leans forward as his horse rears up, ready to charge.',
    animals: ['rearing horse', 'salamanders on his tunic'], sunflowers: false,
    natureSymbols: ['desert', 'pyramids', 'flame-like plume on his helmet'],
    visualNotes: 'A knight in armor and a yellow tunic of salamanders holds up a wand as his horse rears in the desert.'
  }),
  minor('Wands', 13, {
    spokenAliases: [],
    upright: 'Confidence, warmth, magnetism, running things and still being the life of the party.',
    reversed: 'Insecurity, jealousy, burnout from carrying everybody.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'She faces us, open and confident, legs apart on the throne.',
    animals: ['black cat at her feet', 'lions carved on the throne'], sunflowers: true,
    natureSymbols: ['sunflower in her hand', 'sunflowers on the throne back', 'desert hills'],
    visualNotes: 'The queen holds a wand in one hand and a sunflower in the other, with a black cat sitting watchful at her feet.'
  }),
  minor('Wands', 14, {
    spokenAliases: [],
    upright: 'Visionary leadership, taking charge, big picture plus the guts to do it.',
    reversed: 'Arrogance, impatience, a leader who stops listening.',
    gaze: 'toward-viewer-right', gazeConfidence: 'check', gazeNote: 'The king sits turned in profile, looking off ahead of him.',
    animals: ['lions and salamanders on the throne and robe', 'small live salamander at his feet'], sunflowers: false,
    natureSymbols: ['flowering wand', 'desert'],
    visualNotes: 'A king in a crown of flames holds a flowering wand; a little salamander sits on the floor beside the throne.'
  })
];

const CUPS: RwsCard[] = [
  minor('Cups', 1, {
    spokenAliases: [],
    upright: 'New love, emotional overflow, an open heart, a spiritual gift.',
    reversed: 'Blocked feelings, holding love in, emptiness you are not admitting.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; a hand offers the overflowing cup from a cloud.',
    animals: ['white dove carrying a wafer'], sunflowers: false,
    natureSymbols: ['five streams of water', 'water lilies on a pond', 'falling drops'],
    visualNotes: 'A dove dives into a golden cup that pours five streams down into a pond of lotus blossoms.'
  }),
  minor('Cups', 2, {
    spokenAliases: [],
    upright: 'Partnership, mutual attraction, a real connection, two people meeting halfway.',
    reversed: 'Imbalance, a breakdown in communication, a bond out of sync.',
    gaze: 'toward-each-other', gazeConfidence: 'high', gazeNote: 'The man and woman face each other and lock eyes as they exchange cups.',
    animals: ['winged lion head over a caduceus', 'two serpents on the caduceus'], sunflowers: false,
    natureSymbols: ['house on a hill', 'green fields', 'garlands in their hair'],
    visualNotes: 'Two young people pledge cups to each other beneath a caduceus topped by a winged lion head.'
  }),
  minor('Cups', 3, {
    spokenAliases: [],
    upright: 'Friendship, celebration, your people, joy that is shared.',
    reversed: 'Overindulgence, gossip, a third party, feeling left out of the circle.',
    gaze: 'toward-each-other', gazeConfidence: 'high', gazeNote: 'Three women turn in toward each other in a circle, raising their cups.',
    animals: [], sunflowers: false,
    natureSymbols: ['harvest of fruit and pumpkins at their feet', 'flower crowns', 'green field'],
    visualNotes: 'Three women dance and toast with cups held high, a harvest piled at their feet.'
  }),
  minor('Cups', 4, {
    spokenAliases: [],
    upright: 'Apathy, contemplation, not seeing the offer right in front of you.',
    reversed: 'Waking up, saying yes again, reconnecting after a funk.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'He sits with arms crossed staring down at three cups and ignores the fourth being offered to him.',
    animals: [], sunflowers: false,
    natureSymbols: ['tree', 'grassy hill', 'cloud with a hand'],
    visualNotes: 'A young man sits under a tree, arms folded, while a hand from a cloud holds out a fourth cup he does not take.'
  }),
  minor('Cups', 5, {
    spokenAliases: [],
    upright: 'Grief, regret, focusing on what was lost.',
    reversed: 'Acceptance, turning around to see what is still standing, moving on.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'A figure in a black cloak bows over the spilled cups, back turned to the two that are still upright.',
    animals: [], sunflowers: false,
    natureSymbols: ['river', 'bridge', 'castle', 'grey sky'],
    visualNotes: 'Three cups lie spilled in front of the cloaked mourner; two full cups stand behind them, and a bridge leads home across the river.'
  }),
  minor('Cups', 6, {
    spokenAliases: [],
    upright: 'Nostalgia, childhood, innocence, kindness, someone from the past.',
    reversed: 'Stuck in the past, rose-colored memories, needing to grow up.',
    gaze: 'toward-each-other', gazeConfidence: 'high', gazeNote: 'The older child bends toward the younger one, offering a cup of flowers.',
    animals: [], sunflowers: false,
    natureSymbols: ['white star-shaped flowers in the cups', 'old village courtyard'],
    visualNotes: 'Two children in an old courtyard; one hands the other a cup filled with white flowers while a guard walks away in the background.'
  }),
  minor('Cups', 7, {
    spokenAliases: [],
    upright: 'Too many options, fantasy, illusion, needing to choose what is real.',
    reversed: 'Clarity, cutting through illusion, making the call.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'A dark silhouette with their back to us stares at the cups floating in the clouds.',
    animals: ['snake', 'dragon'], sunflowers: false,
    natureSymbols: ['clouds', 'castle', 'jewels', 'laurel wreath'],
    visualNotes: 'Seven cups float in clouds holding a face, a veiled glowing figure, a snake, a castle, jewels, a wreath and a dragon.'
  }),
  minor('Cups', 8, {
    spokenAliases: [],
    upright: 'Walking away from what no longer fulfills you, searching for deeper meaning.',
    reversed: 'Fear of leaving, going back to what you outgrew, drifting.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'A cloaked figure walks away from us and away from the stacked cups.',
    animals: [], sunflowers: false,
    natureSymbols: ['moon with a face over a crescent', 'mountains', 'river', 'rocky path'],
    visualNotes: 'Eight cups are stacked neatly with a gap in the top row while a traveler with a staff heads off into the mountains at night.'
  }),
  minor('Cups', 9, {
    spokenAliases: [],
    upright: 'Satisfaction, a wish coming true, contentment, the "wish card".',
    reversed: 'Smugness, empty indulgence, a wish that does not satisfy.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'A satisfied man sits facing us, arms crossed, smiling.',
    animals: [], sunflowers: false,
    natureSymbols: ['blue cloth over a curved shelf'],
    visualNotes: 'A well-fed man sits on a bench in front of nine cups lined up on a draped, curved table behind him.'
  }),
  minor('Cups', 10, {
    spokenAliases: [],
    upright: 'Emotional fulfillment, family, home, harmony that lasts.',
    reversed: 'Disconnection at home, the picture-perfect image cracking, values out of line.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'The couple has their backs to us, arms raised toward the rainbow, while the kids dance.',
    animals: [], sunflowers: false,
    natureSymbols: ['rainbow of ten cups', 'river', 'trees', 'house on a hill'],
    visualNotes: 'A couple holds each other and raises their arms to a rainbow of cups while two children dance beside them near their home.'
  }),
  minor('Cups', 11, {
    spokenAliases: [],
    upright: 'An emotional message, a creative surprise, a sweet offer, intuition speaking.',
    reversed: 'Emotional immaturity, a blocked creative idea, moodiness.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'He looks at the fish peeking out of his cup.',
    animals: ['fish popping out of the cup'], sunflowers: false,
    natureSymbols: ['sea with waves', 'lotus print on his tunic'],
    visualNotes: 'A young man in a blue hat and lotus tunic stands by the sea, surprised by a fish looking up at him from his cup.'
  }),
  minor('Cups', 12, {
    spokenAliases: [],
    upright: 'Romance, following the heart, an offer or invitation, charm.',
    reversed: 'Moodiness, unrealistic expectations, charm without substance.',
    gaze: 'toward-viewer-right', gazeConfidence: 'check', gazeNote: 'The knight rides slowly, holding the cup out in front of him like an offering.',
    animals: ['white horse', 'fish on his tunic'], sunflowers: false,
    natureSymbols: ['river', 'trees', 'wings on his helmet and heels'],
    visualNotes: 'A knight on a calm white horse carries a cup out ahead of him, moving at a walk, not a gallop.'
  }),
  minor('Cups', 13, {
    spokenAliases: [],
    upright: 'Emotional depth, compassion, intuition, holding space for others.',
    reversed: 'Emotional drain, codependence, losing yourself in other people\'s feelings.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'She gazes down into the closed cup she holds, completely absorbed.',
    animals: ['carved water-babies on the throne'], sunflowers: false,
    natureSymbols: ['water at her feet', 'shells', 'pebbles', 'cliffs'],
    visualNotes: 'A queen sits at the water\'s edge holding an ornate lidded cup with angel handles, the only covered cup in the deck.'
  }),
  minor('Cups', 14, {
    spokenAliases: [],
    upright: 'Emotional balance, calm under pressure, steady compassion.',
    reversed: 'Bottled-up feelings, manipulation, moods running the show.',
    gaze: 'toward-viewer', gazeConfidence: 'check', gazeNote: 'The king sits on his throne on the water and looks out calmly.',
    animals: ['fish leaping from the sea', 'fish amulet on his necklace'], sunflowers: false,
    natureSymbols: ['rough sea', 'ship sailing', 'stone throne floating on the water'],
    visualNotes: 'A king holds a cup and scepter on a throne set in a choppy sea, steady while a fish leaps on one side and a ship sails on the other.'
  })
];

const SWORDS: RwsCard[] = [
  minor('Swords', 1, {
    spokenAliases: [],
    upright: 'A breakthrough, clarity, the truth cutting through.',
    reversed: 'Confusion, a harsh word, clarity you are not ready for.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; a hand from a cloud holds a sword straight up.',
    animals: [], sunflowers: false,
    natureSymbols: ['crown on the sword tip', 'olive branch and palm', 'falling sparks', 'jagged mountains'],
    visualNotes: 'A hand grips an upright sword piercing a golden crown draped with an olive branch and a palm.'
  }),
  minor('Swords', 2, {
    spokenAliases: [],
    upright: 'Stalemate, a hard choice, blocking out emotion to keep the peace.',
    reversed: 'Information overload, the blindfold coming off, the decision forcing itself.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'A blindfolded woman faces us, swords crossed over her heart.',
    animals: [], sunflowers: false,
    natureSymbols: ['calm sea with rocks', 'crescent moon', 'night sky'],
    visualNotes: 'She sits on a stone bench with her back to the water, arms crossed holding two long swords in perfect balance.'
  }),
  minor('Swords', 3, {
    spokenAliases: [],
    upright: 'Heartbreak, painful truth, grief that needs to be felt.',
    reversed: 'Healing, releasing pain, forgiveness, the storm passing.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; just a heart pierced by three swords.',
    animals: [], sunflowers: false,
    natureSymbols: ['storm clouds', 'heavy rain'],
    visualNotes: 'A red heart is stabbed through by three swords against grey rain clouds.'
  }),
  minor('Swords', 4, {
    spokenAliases: [],
    upright: 'Rest, recovery, a needed timeout, quiet.',
    reversed: 'Restlessness, burnout, coming back before you are healed.',
    gaze: 'upward', gazeConfidence: 'high', gazeNote: 'A knight lies on his back on a tomb, hands in prayer, eyes closed.',
    animals: [], sunflowers: false,
    natureSymbols: ['stained glass window', 'church interior'],
    visualNotes: 'A knight\'s effigy rests on a tomb with one sword beneath him and three hanging above, a stained glass window glowing nearby.'
  }),
  minor('Swords', 5, {
    spokenAliases: [],
    upright: 'Conflict, winning at all costs, a hollow victory.',
    reversed: 'Making peace, walking away from the fight, regret after.',
    gaze: 'toward-viewer', gazeConfidence: 'check', gazeNote: 'The man in front smirks as he gathers swords while the other two walk away with their backs turned.',
    animals: [], sunflowers: false,
    natureSymbols: ['jagged clouds', 'sea', 'windy sky'],
    visualNotes: 'A smug man holds three swords with two more at his feet while two defeated figures walk off toward the water.'
  }),
  minor('Swords', 6, {
    spokenAliases: [],
    upright: 'Transition, leaving rough water for calmer shores, moving on.',
    reversed: 'Resisting the move, unfinished business, baggage coming with you.',
    gaze: 'away-from-viewer', gazeConfidence: 'high', gazeNote: 'The ferryman, woman and child all face away from us toward the far shore.',
    animals: [], sunflowers: false,
    natureSymbols: ['choppy water on one side', 'smooth water on the other', 'distant shore with trees'],
    visualNotes: 'A ferryman poles a boat carrying a hooded woman and child, six swords standing upright in the boat.'
  }),
  minor('Swords', 7, {
    spokenAliases: [],
    upright: 'Strategy, sneaking around, getting away with something, going it alone.',
    reversed: 'Coming clean, getting caught, a plan that backfires.',
    gaze: 'toward-viewer-right', gazeConfidence: 'check', gazeNote: 'He tiptoes away with an armful of swords while looking back over his shoulder at the camp.',
    animals: [], sunflowers: false,
    natureSymbols: ['army tents', 'yellow sky'],
    visualNotes: 'A man sneaks out of a military camp carrying five swords, leaving two stuck in the ground, grinning to himself.'
  }),
  minor('Swords', 8, {
    spokenAliases: [],
    upright: 'Feeling trapped, self-imposed limits, a victim story that is not the whole truth.',
    reversed: 'Freeing yourself, new perspective, taking the blindfold off.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'Bound and blindfolded, she faces us without seeing anything.',
    animals: [], sunflowers: false,
    natureSymbols: ['puddles at her feet', 'castle on a cliff', 'grey sky'],
    visualNotes: 'A woman in a red robe stands loosely bound and blindfolded inside a ring of eight swords with a clear gap to walk out of.'
  }),
  minor('Swords', 9, {
    spokenAliases: [],
    upright: 'Anxiety, sleepless nights, the worst-case movie playing in your head.',
    reversed: 'Hope returning, reaching out for help, the fear losing its grip.',
    gaze: 'inward', gazeConfidence: 'high', gazeNote: 'She sits up in bed with her face buried in her hands.',
    animals: [], sunflowers: false,
    natureSymbols: ['black night', 'quilt of roses and zodiac signs'],
    visualNotes: 'Nine swords hang across a black wall above a woman sitting up in bed; the bed panel shows one figure attacking another.'
  }),
  minor('Swords', 10, {
    spokenAliases: [],
    upright: 'Rock bottom, an ending you cannot ignore, it cannot get worse from here.',
    reversed: 'Recovery, getting up, refusing to let it be the end.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'A man lies face down on the ground, ten swords in his back.',
    animals: [], sunflowers: false,
    natureSymbols: ['black sky', 'gold dawn breaking on the horizon', 'still water', 'distant mountains'],
    visualNotes: 'Ten swords pin a man to the shoreline under a black sky, but the dawn is already breaking yellow behind the hills.'
  }),
  minor('Swords', 11, {
    spokenAliases: [],
    upright: 'Curiosity, new ideas, sharp mind, watching and gathering information.',
    reversed: 'Gossip, all talk, defensiveness, scattered thinking.',
    gaze: 'toward-viewer-left', gazeConfidence: 'check', gazeNote: 'He holds his sword up and looks off to the side, alert, as the wind blows.',
    animals: ['flock of birds in the sky'], sunflowers: false,
    natureSymbols: ['windy clouds', 'hills', 'trees bending in the wind'],
    visualNotes: 'A young man braces on uneven ground holding his sword in both hands, birds scattering in the windy sky.'
  }),
  minor('Swords', 12, {
    spokenAliases: [],
    upright: 'Charging ahead, ambition, fast thinking and faster action.',
    reversed: 'Rushing in, aggression, not thinking it through.',
    gaze: 'toward-viewer-left', gazeConfidence: 'check', gazeNote: 'The knight charges full speed with his sword raised overhead.',
    animals: ['white horse at full gallop', 'birds and butterflies on the harness'], sunflowers: false,
    natureSymbols: ['storm clouds', 'trees blown by wind', 'flying birds'],
    visualNotes: 'A knight in armor charges on a galloping horse into the wind, sword raised, cape flying.'
  }),
  minor('Swords', 13, {
    spokenAliases: [],
    upright: 'Clear boundaries, honesty, independence, wisdom earned through pain.',
    reversed: 'Coldness, bitterness, cutting people off.',
    gaze: 'toward-viewer-right', gazeConfidence: 'high', gazeNote: 'She sits in profile facing our right, one hand raised, sword upright in the other.',
    animals: ['butterflies on her crown and throne', 'single bird in the sky', 'cherub head on the throne'], sunflowers: false,
    natureSymbols: ['clouds', 'blue sky', 'trees'],
    visualNotes: 'A queen sits high above the clouds holding her sword straight up, her other hand extended as if inviting the truth.'
  }),
  minor('Swords', 14, {
    spokenAliases: [],
    upright: 'Authority through intellect, truth, clear judgment, ethics.',
    reversed: 'Abuse of power, manipulation, cold logic with no heart.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'The king faces us dead on, sword upright.',
    animals: ['butterflies on the throne', 'birds in the sky'], sunflowers: false,
    natureSymbols: ['clouds', 'trees', 'blue sky'],
    visualNotes: 'A king sits square on his throne holding a sword up and slightly tilted, butterflies carved behind him.'
  })
];

const PENTACLES: RwsCard[] = [
  minor('Pentacles', 1, {
    spokenAliases: [],
    upright: 'A new financial opportunity, a solid start, prosperity you can touch.',
    reversed: 'A missed opportunity, poor planning, money slipping through your hands.',
    gaze: 'none', gazeConfidence: 'high', gazeNote: 'No figure; a hand holds the pentacle out over a garden.',
    animals: [], sunflowers: false,
    natureSymbols: ['white lilies', 'garden path', 'hedge archway of roses', 'distant mountains'],
    visualNotes: 'A hand from a cloud offers a golden pentacle above a lush garden whose path leads through a flowered arch to the mountains.'
  }),
  minor('Pentacles', 2, {
    spokenAliases: [],
    upright: 'Juggling priorities, adapting, keeping it all in the air.',
    reversed: 'Overextended, dropping the ball, disorganized money.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'He dances on one foot, eyes on the two pentacles he is juggling.',
    animals: [], sunflowers: false,
    natureSymbols: ['ships riding big waves', 'infinity loop', 'tall hat'],
    visualNotes: 'A young man juggles two pentacles bound in an infinity loop while ships rise and fall on huge waves behind him.'
  }),
  minor('Pentacles', 3, {
    spokenAliases: [],
    upright: 'Teamwork, skill, being recognized for your craft.',
    reversed: 'Poor teamwork, misalignment, work not being valued.',
    gaze: 'toward-each-other', gazeConfidence: 'high', gazeNote: 'The craftsman on the bench and the two people with the plans face each other in conversation.',
    animals: [], sunflowers: false,
    natureSymbols: ['stone cathedral arch with three pentacles'],
    visualNotes: 'A stonemason on a bench works on a cathedral while a monk and a man holding the blueprints consult with him.'
  }),
  minor('Pentacles', 4, {
    spokenAliases: [],
    upright: 'Security, saving, control, holding on tight.',
    reversed: 'Greed, scarcity mindset, or finally loosening your grip.',
    gaze: 'toward-viewer', gazeConfidence: 'high', gazeNote: 'He faces us, clutching a pentacle to his chest.',
    animals: [], sunflowers: false,
    natureSymbols: ['city behind him', 'grey sky'],
    visualNotes: 'A crowned man sits with a pentacle on his head, one hugged to his chest and one under each foot, the city at his back.'
  }),
  minor('Pentacles', 5, {
    spokenAliases: [],
    upright: 'Hardship, feeling left out in the cold, worry about money or health.',
    reversed: 'Recovery, accepting help, the cold spell ending.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'Two people trudge through the snow with heads down, walking right past the lit window.',
    animals: [], sunflowers: false,
    natureSymbols: ['falling snow', 'stained glass window glowing with five pentacles'],
    visualNotes: 'A man on crutches with a bandaged leg and a woman wrapped in a shawl struggle through snow outside a warm, lit church window.'
  }),
  minor('Pentacles', 6, {
    spokenAliases: [],
    upright: 'Generosity, giving and receiving, fair exchange.',
    reversed: 'Strings attached, debt, power imbalance in giving.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'The merchant looks down at the kneeling person he is giving coins to.',
    animals: [], sunflowers: false,
    natureSymbols: ['balanced scales', 'town in the distance'],
    visualNotes: 'A merchant holds balanced scales in one hand and drops coins to one of two people kneeling at his feet.'
  }),
  minor('Pentacles', 7, {
    spokenAliases: [],
    upright: 'Patience, long-term investment, assessing what you have grown.',
    reversed: 'Impatience, effort with no payoff, rethinking where you invest.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'He leans on his hoe and looks at the pentacles growing on the vine.',
    animals: [], sunflowers: false,
    natureSymbols: ['leafy vine with seven pentacles', 'garden', 'hoe'],
    visualNotes: 'A farmer rests on his hoe and studies a bush heavy with pentacles, waiting to see if the harvest is worth it.'
  }),
  minor('Pentacles', 8, {
    spokenAliases: [],
    upright: 'Mastery, diligence, putting in the reps.',
    reversed: 'Perfectionism, boredom, cutting corners.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'He bends over his work, eyes on the pentacle he is carving.',
    animals: [], sunflowers: false,
    natureSymbols: ['town in the distance', 'work bench'],
    visualNotes: 'A craftsman sits at a bench hammering a pentacle, six finished ones hung on a post and one more at his feet.'
  }),
  minor('Pentacles', 9, {
    spokenAliases: [],
    upright: 'Independence, self-made abundance, luxury you earned.',
    reversed: 'Overwork, financial setbacks, depending on others for security.',
    gaze: 'inward', gazeConfidence: 'check', gazeNote: 'She stands in her garden and turns her attention to the hooded falcon on her glove.',
    animals: ['hooded falcon on her gloved hand', 'snail at her feet'], sunflowers: false,
    natureSymbols: ['grapevines heavy with fruit', 'manor house', 'garden'],
    visualNotes: 'A woman in a robe of flowers stands among grapevines and nine pentacles, a falcon resting calmly on her gloved hand.'
  }),
  minor('Pentacles', 10, {
    spokenAliases: [],
    upright: 'Legacy, generational wealth, family, long-term security.',
    reversed: 'Family conflict over money, inheritance issues, short-term thinking.',
    gaze: 'none', gazeConfidence: 'check', gazeNote: 'An old man sits petting his dogs while the couple and child behind him are turned toward each other.',
    animals: ['two white dogs'], sunflowers: false,
    natureSymbols: ['stone archway', 'castle town', 'coat of arms', 'vines'],
    visualNotes: 'Ten pentacles hang in the Tree of Life pattern over a family scene: grandfather with two dogs, a couple and a child under an arch.'
  }),
  minor('Pentacles', 11, {
    spokenAliases: [],
    upright: 'A new skill, study, a practical opportunity, a first step toward a goal.',
    reversed: 'Procrastination, lack of focus, learning without doing.',
    gaze: 'inward', gazeConfidence: 'high', gazeNote: 'He holds the pentacle up at eye level and studies it intently.',
    animals: [], sunflowers: false,
    natureSymbols: ['freshly plowed field', 'trees', 'flowers', 'distant mountain'],
    visualNotes: 'A young man stands in a green field holding a pentacle up in both hands like he is reading it.'
  }),
  minor('Pentacles', 12, {
    spokenAliases: [],
    upright: 'Steady progress, routine, reliability, slow but sure.',
    reversed: 'Stuck in a rut, laziness, or obsessing over the work.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'He sits still on his standing horse and looks down at the pentacle in his hand.',
    animals: ['heavy dark horse standing still'], sunflowers: false,
    natureSymbols: ['plowed field', 'green sprigs on the helmet and the horse'],
    visualNotes: 'The only knight whose horse is not moving: a heavy work horse stands in a plowed field while the knight holds a pentacle.'
  }),
  minor('Pentacles', 13, {
    spokenAliases: [],
    upright: 'Nurturing, practical care, being the provider and the comfort.',
    reversed: 'Self-neglect, smothering, work-home imbalance.',
    gaze: 'downward', gazeConfidence: 'high', gazeNote: 'She looks down lovingly at the pentacle in her lap.',
    animals: ['rabbit in the corner', 'goat head carved on the throne'], sunflowers: false,
    natureSymbols: ['roses arching overhead', 'lush garden', 'fruit carvings', 'distant mountains'],
    visualNotes: 'A queen sits in a garden bower framed by roses, cradling a pentacle, with a small rabbit at her feet.'
  }),
  minor('Pentacles', 14, {
    spokenAliases: [],
    upright: 'Wealth, business sense, abundance built on discipline.',
    reversed: 'Greed, materialism, stubbornness about money.',
    gaze: 'downward', gazeConfidence: 'check', gazeNote: 'The king looks down at the pentacle resting on his knee.',
    animals: ['bull heads carved on the throne', 'boar head under his foot'], sunflowers: false,
    natureSymbols: ['robe covered in grapevines', 'castle behind', 'flowers'],
    visualNotes: 'A king in a robe of grapes sits on a bull-carved throne holding a scepter and a pentacle, one armored foot on a boar\'s head.'
  })
];

export const RWS_DICTIONARY: readonly RwsCard[] = [...MAJORS, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES];

const BY_ID = new Map(RWS_DICTIONARY.map((c) => [c.id, c]));

export function getCardById(id: string): RwsCard | undefined {
  return BY_ID.get(id);
}

export function requireCard(id: string): RwsCard {
  const card = BY_ID.get(id);
  if (!card) throw new Error(`Unknown card id: ${id}`);
  return card;
}
