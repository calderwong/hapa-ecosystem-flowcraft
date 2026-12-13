// A chapter is an editorial choice of focus, never a second inventory.
// The first six IDs are a spread of example stars. Every other member follows
// in its original group. The seven shots share the opening atlas as frame zero.
const chakraBook = Object.freeze({
  7: {
    verb: 'Remember', form: 'lotus', title: 'Can I check a memory?',
    purpose: 'Save experiences with their sources so you can check them later.',
    lesson: 'Second Brain holds personal memories. Writers use the Worldbuilding Wiki to record agreed facts about a story. A character’s memory can differ from what actually happened.',
    leads: ['second-brain-node','turn-ledger','character-sheet','memvid-node','wiki-viewer','chronicle'],
    cue: 'Follow a memory back to its source.',
    reel: 'second-brain-node',
    watch: 'The character remembers a finished map. The original offer was to help draw one.'
  },
  6: {
    verb: 'Understand', form: 'iris', title: 'What should change?',
    purpose: 'Decide what an AI character learns and how it should behave next time.',
    lesson: 'Dreamer compares past experiences and suggests a lesson. Review the suggestion, then use Avatar Builder to give a character a new habit, skill or appearance.',
    leads: ['avatar-builder','avatar-dashboard','neon-avatar-sorter','dreamer','wisdom-studio','skills-app'],
    cue: 'Turn a lesson into a character trait.',
    reel: 'avatar-builder',
    watch: 'Open Blue’s profile. One rule tells the character to ask for evidence.'
  },
  5: {
    verb: 'Express', form: 'wave', title: 'Who can hear me?',
    purpose: 'Make speech, gestures and music visible or audible to the right people.',
    lesson: 'Roomlet lets two people follow one table from different screens. Other Voice tools turn speech into text, animate a face or make sound visible.',
    leads: ['roomlet','chat-app','drama','emoji-keyboard','mesh-avatar','cymatica'],
    cue: 'Let one signal reach two listeners.',
    reel: 'roomlet',
    watch: 'Two guests join the same table. One looks at Sun while the other looks at Moon.'
  },
  4: {
    verb: 'Coordinate', form: 'weave', title: 'What runs a turn?',
    purpose: 'Bring the right character, memories and AI model together for one task.',
    lesson: 'Harness prepares a turn and returns the reply. Other tools launch the apps, check access and show people where work stopped or succeeded.',
    leads: ['harness','hapa','quest-keeper','dash','overwatch-kanban','telemetry-node'],
    cue: 'Bring separate tools together for one turn.',
    reel: 'harness',
    watch: 'Switch the model, then ask “When?” The conversation still includes the earlier answer.'
  },
  3: {
    verb: 'Choose', form: 'compass', title: 'Whose choice is it?',
    purpose: 'Choose a role, decide what a character knows and give them choices.',
    lesson: 'A shopkeeper can act on what they saw in the shop. Hapa NPC limits what that character knows. The game checks whether a proposed action can happen.',
    leads: ['tables','role-npc','ship-node','catalog-node','harbor-storefront','cardappprototype'],
    cue: 'Choose one path among several.',
    reel: 'tables',
    watch: 'Choose where Pip and Nori stand. The table keeps their places when you reopen it.'
  },
  2: {
    verb: 'Make', form: 'fan', title: 'What can we make?',
    purpose: 'Turn an idea into a story, song, image or Card someone else can use.',
    lesson: 'A writer can draft a scene, an artist can design a place and a musician can give it a theme. Hapa Cards keep those pieces connected to their sources.',
    leads: ['anvil-node','writers-room','role-audio-atlas','flowcraft','flux-edit','song-registry'],
    cue: 'Gather separate pieces into a Card.',
    reel: 'anvil-node',
    watch: 'Link the Lantern Card to Pike Quay. Run the check again and the missing link is gone.'
  },
  1: {
    verb: 'Experience', form: 'globe', title: 'How did that move turn out?',
    purpose: 'Play a game or explore a place and see the consequences of a choice.',
    lesson: 'The game applies its rules, moves the pieces and shows the outcome. A replay lets you revisit that turn, compare choices and spot a lesson for next time.',
    leads: ['verseus-prototype','papas-island-godot','cultivation-duel','tarot-edh','language','echo-island'],
    cue: 'Watch a choice change the world.',
    reel: 'verseus-prototype',
    watch: 'Follow the blue group as it moves, then turns away. The replay lets you see where it split.'
  }
});
