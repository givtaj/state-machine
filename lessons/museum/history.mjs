// The dates refer to the work on display. The photograph can be from a different year.
const turing = 'https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf'

export const history = {
  turing: {
    people: ['Alan Turing'],
    exhibit: 'The paper machine',
    story: 'David Hilbert and Wilhelm Ackermann asked if one method could check every logical argument. Turing used a machine that writes 0 and 1 to show what it means to follow rules. He and Alonzo Church independently proved that no such method can always finish and answer correctly.',
    paper: turing + '#page=4',
    design: ['Mathematics journals of the 1930s', turing],
  },
  growing: {
    people: ['Alan Turing'],
    exhibit: 'A tape with memory',
    story: 'In his second example, Turing gave the pencil a way to leave notes. A tiny mark tells it which digits it has already counted. Decades later, Mike Davey built the working tape machine in the photos.',
    paper: turing + '#page=5',
    design: ['Streamlined British railway posters', 'https://collection.sciencemuseumgroup.org.uk/objects/co483996/poster-the-silver-jubilee'],
  },
  post: {
    people: ['Emil Post'],
    exhibit: 'The box worker',
    story: 'In 1936, Post imagined a worker walking along a row of boxes, making or erasing one mark at a time. He developed his model independently of Turing. We wrote this short program to show how the worker could add one.',
    paper: 'https://www.wolframscience.com/prizes/tm23/images/Post.pdf#page=2',
    design: ['WPA work posters', 'https://www.loc.gov/item/92517365/'],
  },
  shannon: {
    people: ['Claude Shannon'],
    exhibit: 'The combination lock',
    story: 'At MIT, Shannon saw a connection between George Boole’s algebra and electrical switches. A switch could stand for yes or no. In his 1937 thesis, he used that idea to design a lock that remembers the order of your presses.',
    paper: 'https://fab.cba.mit.edu/classes/862.16/notes/computation/Shannon-1937.pdf#page=56',
    design: ['Electrical drafting and relay diagrams', 'https://fab.cba.mit.edu/classes/862.16/notes/computation/Shannon-1937.pdf#page=8'],
  },
  neurons: {
    people: ['Warren McCulloch', 'Walter Pitts'],
    exhibit: 'The artificial neuron',
    story: 'McCulloch studied the nervous system. Pitts studied logic. In 1943 they asked how brain cells could work together to make a decision. A cell in their model either fired or stayed quiet.',
    paper: 'https://www.cs.cmu.edu/~cdm/resources/McCullochPitts1943.pdf#page=4',
    design: ['1940s cathode-ray oscilloscopes', 'https://collection.sciencemuseumgroup.org.uk/objects/co34353/cathode-ray-oscilloscope-about-1945'],
  },
  kleene: {
    people: ['Stephen Kleene'],
    exhibit: 'The pattern reader',
    story: 'Kleene picked up a question from McCulloch and Pitts. What patterns can a network recognize? In 1951 he showed how to describe them with a few operations, including repetition. That idea lives on in regular expressions.',
    paper: 'https://www.cs.cmu.edu/~cdm/resources/Kleene1951.pdf',
    design: ['A 1951 amateur radio postcard', 'https://collection.sfomuseum.org/objects/1846754321/'],
  },
  huffman: {
    people: ['David Huffman'],
    exhibit: 'The bus stop signal',
    story: 'At MIT, Huffman put a circuit’s possible responses into a table. Rows that always led to the same result could be combined before anyone wired the circuit. Fewer rows could mean fewer switches.',
    paper: 'https://dspace.mit.edu/handle/1721.1/4804',
    design: ['New York transit signs and vehicles', 'https://www.nytransitmuseum.org/vintage-fleet/'],
  },
  mealy: {
    people: ['George Mealy'],
    exhibit: 'The ticket dispenser',
    story: 'At Bell Labs, Mealy showed how a circuit’s response can depend on both its memory and the new input. Try two identical coins in our dispenser. The first gives you credit. The second gets you a ticket.',
    paper: 'https://archive.org/details/bstj34-5-1045',
    design: ['London bus tickets', 'https://library.ltmuseum.co.uk/portal/Default/en-GB/Custom/Reinohl'],
  },
  moore: {
    people: ['Edward Moore'],
    exhibit: 'The mystery box',
    story: 'Moore imagined a sealed machine with buttons and a display. Could you work out what was hidden inside just by trying the buttons? The four settings here follow Machine A from his 1956 paper.',
    paper: 'https://www.cs.cmu.edu/~cdm/resources/Moore1956-gedanken-experiments.pdf#page=6',
    design: ['The 1956 Braun radio by Dieter Rams and Hans Gugelot', 'https://www.moma.org/collection/works/2649'],
  },
  'rabin-scott': {
    people: ['Michael Rabin', 'Dana Scott'],
    exhibit: 'Branching paths',
    story: 'Rabin and Scott let a machine follow several paths at once. In 1959 they proved that a machine with just one move for each input can recognize the same messages. It remembers the whole set of places it might be.',
    paper: 'https://www.cs.cmu.edu/~cdm/resources/RabinScott1959.pdf#page=7',
    design: ['Swiss posters by Josef Müller-Brockmann', 'https://www.moma.org/collection/works/5650'],
  },
}
