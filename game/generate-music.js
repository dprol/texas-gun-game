// Script to generate Texas-style country music using Web Audio API
// Run this in browser console or use it to create audio programmatically

function generateTexasMusic() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const duration = 120; // 2 minutes
    const sampleRate = audioContext.sampleRate;
    const buffer = audioContext.createBuffer(2, duration * sampleRate, sampleRate);

    // Simple country-style melody pattern
    const tempo = 120; // BPM
    const beatDuration = 60 / tempo;

    // Country chord progression: C - F - G - C
    const notes = [
        { freq: 261.63, duration: beatDuration * 4 },  // C
        { freq: 349.23, duration: beatDuration * 4 },  // F
        { freq: 392.00, duration: beatDuration * 4 },  // G
        { freq: 261.63, duration: beatDuration * 4 },  // C
    ];

    for (let channel = 0; channel < 2; channel++) {
        const data = buffer.getChannelData(channel);
        let time = 0;
        let index = 0;

        while (time < duration) {
            const note = notes[index % notes.length];
            const noteSamples = note.duration * sampleRate;

            for (let i = 0; i < noteSamples && (time * sampleRate + i) < data.length; i++) {
                const t = i / sampleRate;
                const envelope = Math.exp(-t * 2); // Decay envelope

                // Main melody (guitar-like)
                const melody = Math.sin(2 * Math.PI * note.freq * t) * envelope * 0.3;

                // Bass line (one octave lower)
                const bass = Math.sin(2 * Math.PI * (note.freq / 2) * t) * 0.2;

                // Harmonic (fifth above)
                const harmonic = Math.sin(2 * Math.PI * (note.freq * 1.5) * t) * envelope * 0.15;

                data[Math.floor(time * sampleRate + i)] = melody + bass + harmonic;
            }

            time += note.duration;
            index++;
        }
    }

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gainNode = audioContext.createGain();
    gainNode.gain.value = 0.3;

    source.connect(gainNode);
    gainNode.connect(audioContext.destination);

    source.start(0);

    return { source, audioContext };
}

// Export for use in game
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { generateTexasMusic };
}
