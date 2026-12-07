export const extra = {
  "Logic": [
    [
      "If today is Monday, what day is tomorrow?|Tuesday|Wednesday|Sunday",
      "Which is larger: 9 or 4?|9|4",
      "Which does not belong: apple, pear, chair?|chair|apple|pear",
      "A box contains only blue balls. What color is a drawn ball?|blue|red|green"
    ],
    [
      "All squares are rectangles. Must a square be a rectangle?|Yes|No",
      "Some birds cannot fly. Does this mean no birds fly?|No|Yes",
      "A is taller than B; B is taller than C. Who is tallest?|A|B|C",
      "If no dogs are reptiles, can a dog be a reptile?|No|Yes"
    ],
    [
      "If P implies Q and Q is false, what is P?|False|True|Unknown",
      "All A are B and no B are C. Can an A be C?|No|Yes",
      "Exactly two of three switches are on. One is off. How many others are on?|2|1|0",
      "Some A are B and all B are C. Are some A necessarily C?|Yes|No"
    ],
    [
      "If P or Q is true and P is false, what is Q?|True|False|Unknown",
      "Not every A is B means what?|Some A are not B|No A are B|Every A is B",
      "P implies Q and Q implies R. P is true. What is R?|True|False|Unknown",
      "Exactly one of P and Q is true; Q and R have equal truth values. P is true. What is R?|False|True|Unknown"
    ]
  ],
  "AI": [
    [
      "Which task predicts a numeric value?|Regression|Classification|Clustering",
      "Which task assigns labels?|Classification|Regression|Sorting",
      "What does CNN stand for?|Convolutional neural network|Central numeric network",
      "Which is an example of unlabeled learning?|Clustering|Supervised classification"
    ],
    [
      "Which metric is TP/(TP+FP)?|Precision|Recall|Accuracy",
      "Which metric is TP/(TP+FN)?|Recall|Precision|Specificity",
      "Which split tunes hyperparameters?|Validation|Test|Production",
      "Which activation outputs values between zero and one?|Sigmoid|ReLU|Identity"
    ],
    [
      "Which method reduces variance by averaging models?|Bagging|Gradient descent|Tokenization",
      "What can cause optimistic evaluation?|Data leakage|Held-out testing|Random initialization",
      "What does dropout randomly deactivate during training?|Units|Labels|Datasets",
      "Which loss is common for multiclass classification?|Cross entropy|Mean absolute error|Cosine distance"
    ],
    [
      "What does importance sampling correct for?|Distribution mismatch|Floating point overflow|Label encoding",
      "Which objective is used in variational inference?|ELBO|BLEU|AUROC",
      "What does calibration compare?|Predicted probabilities and observed frequencies|Parameter counts and latency|Training and test sizes",
      "Which technique computes gradients using reverse-mode differentiation?|Backpropagation|Beam search|K-means"
    ]
  ],
  "Programming": [
    [
      "Python: 2 ** 3?|8|6|9",
      "Python: type([]).__name__?|list|dict|tuple",
      "Which keyword defines a Python function?|def|class|import",
      "Python: len('abc')?|3|2|4"
    ],
    [
      "Python: bool([])?|False|True",
      "Python: list(range(3))?|[0, 1, 2]|[1, 2, 3]|[0, 1, 2, 3]",
      "Python: 10 % 3?|1|3|0",
      "Which structure stores unique hashable elements?|set|list|str"
    ],
    [
      "Worst-case time of binary search on a sorted array?|O(log n)|O(n)|O(1)",
      "Which protocol enables Python with statements?|Context manager|Iterator only|Descriptor only",
      "Which method advances an iterator?|__next__|__len__|__enter__",
      "Which data structure supports FIFO?|Queue|Stack|Heap only"
    ],
    [
      "Python: what does a descriptor's __get__ customize?|Attribute access|Module loading|Garbage collection",
      "What does a Python coroutine require to progress when suspended?|Resumption by a caller or scheduler|A new process|A global lock",
      "Which property makes a transaction appear indivisible?|Atomicity|Durability|Availability",
      "What does a Bloom filter permit?|False positives|False negatives for inserted items|Exact membership always"
    ]
  ],
  "Medical": [
    [
      "Which organ primarily exchanges oxygen and carbon dioxide?|Lungs|Stomach|Kidneys",
      "Which tissue connects muscle to bone?|Tendon|Cartilage|Nerve",
      "Which organ produces bile?|Liver|Heart|Spleen",
      "Which blood components help clotting?|Platelets|Neurons|Alveoli"
    ],
    [
      "Which organ filters blood to form urine?|Kidney|Pancreas|Thyroid",
      "Which part of the neuron usually carries signals away from the cell body?|Axon|Nucleus|Dendrite",
      "Which hormone is produced by pancreatic beta cells?|Insulin|Cortisol|Melatonin",
      "Which vessels carry blood away from the heart?|Arteries|Veins|Lymphatics"
    ],
    [
      "Which cells produce antibodies?|Plasma cells|Erythrocytes|Platelets",
      "Which part of the nephron is the main site of glucose reabsorption?|Proximal tubule|Collecting duct|Glomerulus",
      "Which cranial nerve is primarily responsible for smell?|I|II|VIII",
      "Which electrolyte is the main extracellular cation?|Sodium|Potassium|Magnesium"
    ],
    [
      "Which immunoglobulin crosses the placenta most efficiently?|IgG|IgM|IgA",
      "Which enzyme converts angiotensin I to angiotensin II?|ACE|Renin|Aldosterone",
      "Which cardiac phase normally starts after the aortic valve closes?|Isovolumetric relaxation|Ventricular ejection|Isovolumetric contraction",
      "Which transporter is inhibited by loop diuretics in the thick ascending limb?|NKCC2|SGLT2|ENaC"
    ]
  ]
};
