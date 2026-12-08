export const extra = {
  "Logic": [
    [
      "If today is Monday, what day is tomorrow?|Tuesday|Wednesday|Sunday",
      "Which is larger: 9 or 4?|9|4",
      "Which does not belong: apple, pear, chair?|chair|apple|pear",
      "A box contains only blue balls. What color is a drawn ball?|blue|red|green",
      "A tray holds only red cups. What color is any cup from the tray?|Red|Blue|Green",
      "A arrives before B. Who arrives first?|A|B",
      "Which is the only even number: 3, 6, 9?|6|3|9",
      "A is left of B. Which is farther left?|A|B",
      "A door is either open or closed. It is not open. What is it?|Closed|Open"
    ],
    [
      "All squares are rectangles. Must a square be a rectangle?|Yes|No",
      "Some birds cannot fly. Does this mean no birds fly?|No|Yes",
      "A is taller than B; B is taller than C. Who is tallest?|A|B|C",
      "If no dogs are reptiles, can a dog be a reptile?|No|Yes",
      "All roses are plants. No plants are machines. Can a rose be a machine?|No|Yes",
      "If X is larger than Y and Y is larger than Z, which is smallest?|Z|X|Y",
      "A rule requires both a ticket and ID. A person has no ID. Do they satisfy the rule?|No|Yes",
      "Exactly one of two lights is on. The first is on. What is the second?|Off|On",
      "Every member of group X is in group Y. Sam is not in Y. Is Sam in X?|No|Yes"
    ],
    [
      "If P implies Q and Q is false, what is P?|False|True|Unknown",
      "All A are B and no B are C. Can an A be C?|No|Yes",
      "Exactly two of three switches are on. One is off. How many others are on?|2|1|0",
      "Some A are B and all B are C. Are some A necessarily C?|Yes|No",
      "If P implies Q and Q is true, is P necessarily true?|No|Yes",
      "No A are B; some C are A. Are some C necessarily not B?|Yes|No",
      "P and Q cannot both be true. P is true. What is Q?|False|True|Unknown",
      "A is before B, C is after B, D is before A. Which comes first?|D|A|B|C",
      "Exactly one of P, Q and R is true. P and Q are false. What is R?|True|False|Unknown"
    ],
    [
      "If P or Q is true and P is false, what is Q?|True|False|Unknown",
      "Not every A is B means what?|Some A are not B|No A are B|Every A is B",
      "P implies Q and Q implies R. P is true. What is R?|True|False|Unknown",
      "Exactly one of P and Q is true; Q and R have equal truth values. P is true. What is R?|False|True|Unknown",
      "P implies Q, Q implies R, and R is false. What is P?|False|True|Unknown",
      "If all A are B and some B are C, must some A be C?|No|Yes",
      "P and Q have opposite truth values; Q and R also have opposite truth values. If R is true, what is P?|True|False|Unknown",
      "Neither P nor Q is true. What is the truth value of P or Q?|False|True|Unknown",
      "P implies Q. Q implies P. P is false. What is Q?|False|True|Unknown"
    ]
  ],
  "AI": [
    [
      "Which task predicts a numeric value?|Regression|Classification|Clustering",
      "Which task assigns labels?|Classification|Regression|Sorting",
      "What does CNN stand for?|Convolutional neural network|Central numeric network",
      "Which is an example of unlabeled learning?|Clustering|Supervised classification",
      "What does NLP stand for?|Natural language processing|Numeric learning pipeline|Network latency prediction",
      "What type of learning uses labeled examples?|Supervised learning|Unsupervised learning",
      "What task groups similar unlabeled observations?|Clustering|Regression|Classification",
      "What is the usual term for a model input variable?|Feature|Epoch|Loss",
      "What is one complete pass through the training dataset called?|Epoch|Batch|Token"
    ],
    [
      "Which metric is TP/(TP+FP)?|Precision|Recall|Accuracy",
      "Which metric is TP/(TP+FN)?|Recall|Precision|Specificity",
      "Which split tunes hyperparameters?|Validation|Test|Production",
      "Which activation outputs values between zero and one?|Sigmoid|ReLU|Identity",
      "What method rescales features to zero mean and unit variance?|Standardization|Tokenization|One-hot encoding",
      "What metric is the harmonic mean of precision and recall?|F1 score|Accuracy|Specificity",
      "What is the fraction of actual negatives correctly classified called?|Specificity|Sensitivity|Precision",
      "Which optimizer uses adaptive first and second moment estimates?|Adam|Plain SGD|K-means",
      "What problem occurs when training performance is high but held-out performance is poor due to excessive fitting?|Overfitting|Underfitting|Quantization"
    ],
    [
      "Which method reduces variance by averaging models?|Bagging|Gradient descent|Tokenization",
      "What can cause optimistic evaluation?|Data leakage|Held-out testing|Random initialization",
      "What does dropout randomly deactivate during training?|Units|Labels|Datasets",
      "Which loss is common for multiclass classification?|Cross entropy|Mean absolute error|Cosine distance",
      "Which method trains trees sequentially to correct prior errors?|Boosting|Bagging|Clustering",
      "Which regularizer adds the sum of absolute parameter values to the loss?|L1|L2|Dropout",
      "Which method reduces dimensionality using orthogonal directions of maximum variance?|PCA|K-means|Naive Bayes",
      "Which operation converts logits into a categorical probability distribution?|Softmax|ReLU|Identity",
      "Which technique bounds the gradient norm?|Gradient clipping|Label smoothing|Pooling"
    ],
    [
      "What does importance sampling correct for?|Distribution mismatch|Floating point overflow|Label encoding",
      "Which objective is used in variational inference?|ELBO|BLEU|AUROC",
      "What does calibration compare?|Predicted probabilities and observed frequencies|Parameter counts and latency|Training and test sizes",
      "Which technique computes gradients using reverse-mode differentiation?|Backpropagation|Beam search|K-means",
      "What divergence measures the expected log density ratio under its first distribution?|KL divergence|Euclidean distance|Cosine similarity",
      "Which estimator differentiates a sampled continuous latent variable through a deterministic transform of independent noise?|Reparameterization trick|Beam search|Max pooling",
      "What term describes a shift in input distribution with unchanged conditional label distribution?|Covariate shift|Label noise|Concept drift",
      "Which learning paradigm updates a target policy while sampling from a different behavior policy?|Off-policy learning|On-policy learning|Supervised learning",
      "Which matrix decomposition uses singular vectors and singular values?|SVD|Cholesky decomposition|LU decomposition"
    ]
  ],
  "Programming": [
    [
      "Python: 2 ** 3?|8|6|9",
      "Python: type([]).__name__?|list|dict|tuple",
      "Which keyword defines a Python function?|def|class|import",
      "Python: len('abc')?|3|2|4",
      "Python: 5 - 2?|3|7|2",
      "Python: len((1, 2))?|2|1|3",
      "Which Python keyword introduces a conditional branch before any elif?|if|for|def",
      "Python: type(42).__name__?|int|str|float",
      "Python: 4 == 4?|True|False"
    ],
    [
      "Python: bool([])?|False|True",
      "Python: list(range(3))?|[0, 1, 2]|[1, 2, 3]|[0, 1, 2, 3]",
      "Python: 10 % 3?|1|3|0",
      "Which structure stores unique hashable elements?|set|list|str",
      "Python: abs(-7)?|7|-7|0",
      "Python: sum([2, 3, 4])?|9|8|10",
      "Python: [10, 20, 30][-1]?|30|10|20",
      "Which Python keyword handles an exception after try?|except|raise|return",
      "Python: len(set([1, 1, 2]))?|2|3|1"
    ],
    [
      "Worst-case time of binary search on a sorted array?|O(log n)|O(n)|O(1)",
      "Which protocol enables Python with statements?|Context manager|Iterator only|Descriptor only",
      "Which method advances an iterator?|__next__|__len__|__enter__",
      "Which data structure supports FIFO?|Queue|Stack|Heap only",
      "Which data structure implements last-in-first-out access?|Stack|Queue|Graph",
      "Which traversal of an unweighted graph finds shortest paths in edge count?|Breadth-first search|Depth-first search|Inorder traversal",
      "What is the worst-case comparison time of merge sort?|O(n log n)|O(n)|O(n^2)",
      "Which Python special method initializes an instance after allocation?|__init__|__new__|__iter__",
      "Which concurrency issue occurs when threads wait indefinitely for resources held by one another?|Deadlock|Cache miss|Serialization"
    ],
    [
      "Python: what does a descriptor's __get__ customize?|Attribute access|Module loading|Garbage collection",
      "What does a Python coroutine require to progress when suspended?|Resumption by a caller or scheduler|A new process|A global lock",
      "Which property makes a transaction appear indivisible?|Atomicity|Durability|Availability",
      "What does a Bloom filter permit?|False positives|False negatives for inserted items|Exact membership always",
      "Which transaction isolation anomaly reads data written by an uncommitted transaction?|Dirty read|Phantom read|Lost update",
      "What term describes an operation that can be repeated without changing the result beyond the first application?|Idempotence|Polymorphism|Recursion",
      "Which consistency model requires operations to appear to occur atomically between invocation and response while respecting real-time order?|Linearizability|Eventual consistency|Causal consistency",
      "Which Python special method creates a new instance before initialization?|__new__|__init__|__del__",
      "Which data structure supports amortized near-constant union and find with path compression and union by rank?|Disjoint-set union|Binary search tree|FIFO queue"
    ]
  ],
  "Medical": [
    [
      "Which organ primarily exchanges oxygen and carbon dioxide?|Lungs|Stomach|Kidneys",
      "Which tissue connects muscle to bone?|Tendon|Cartilage|Nerve",
      "Which organ produces bile?|Liver|Heart|Spleen",
      "Which blood components help clotting?|Platelets|Neurons|Alveoli",
      "Which organ is primarily responsible for conscious thought?|Brain|Liver|Spleen",
      "Which bones protect the heart and lungs in the chest?|Ribs|Femurs|Carpals",
      "Which organ stores urine before urination?|Bladder|Gallbladder|Stomach",
      "Which pigment in red blood cells binds oxygen?|Hemoglobin|Melanin|Keratin",
      "Which organ is primarily responsible for hearing?|Ear|Eye|Nose"
    ],
    [
      "Which organ filters blood to form urine?|Kidney|Pancreas|Thyroid",
      "Which part of the neuron usually carries signals away from the cell body?|Axon|Nucleus|Dendrite",
      "Which hormone is produced by pancreatic beta cells?|Insulin|Cortisol|Melatonin",
      "Which vessels carry blood away from the heart?|Arteries|Veins|Lymphatics",
      "Which chamber pumps blood into the aorta?|Left ventricle|Right ventricle|Left atrium",
      "Which vitamin is needed for normal synthesis of several clotting factors?|Vitamin K|Vitamin C|Vitamin B12",
      "Which hormone primarily raises blood glucose by stimulating hepatic glucose output during fasting?|Glucagon|Insulin|Melatonin",
      "Which structure separates the thoracic and abdominal cavities?|Diaphragm|Trachea|Esophagus",
      "Which cell type forms myelin in the peripheral nervous system?|Schwann cells|Oligodendrocytes|Erythrocytes"
    ],
    [
      "Which cells produce antibodies?|Plasma cells|Erythrocytes|Platelets",
      "Which part of the nephron is the main site of glucose reabsorption?|Proximal tubule|Collecting duct|Glomerulus",
      "Which cranial nerve is primarily responsible for smell?|I|II|VIII",
      "Which electrolyte is the main extracellular cation?|Sodium|Potassium|Magnesium",
      "Which cranial nerve innervates most muscles of facial expression?|VII|V|IX",
      "Which ion is the major intracellular cation?|Potassium|Sodium|Chloride",
      "Which nephron structure filters plasma into Bowman's space?|Glomerulus|Collecting duct|Distal tubule",
      "Which immunoglobulin class predominates in normal human serum?|IgG|IgE|IgM",
      "Which acid-base disorder has a primary rise in arterial carbon dioxide?|Respiratory acidosis|Metabolic acidosis|Respiratory alkalosis"
    ],
    [
      "Which immunoglobulin crosses the placenta most efficiently?|IgG|IgM|IgA",
      "Which enzyme converts angiotensin I to angiotensin II?|ACE|Renin|Aldosterone",
      "Which cardiac phase normally starts after the aortic valve closes?|Isovolumetric relaxation|Ventricular ejection|Isovolumetric contraction",
      "Which transporter is inhibited by loop diuretics in the thick ascending limb?|NKCC2|SGLT2|ENaC",
      "Which enzyme catalyzes hydration of carbon dioxide in erythrocytes?|Carbonic anhydrase|Hexokinase|Pepsin",
      "Which complement protein is cleaved into C3a and C3b?|C3|C5|C9",
      "Which receptor class mediates insulin signaling at the cell surface?|Receptor tyrosine kinase|G protein-coupled receptor|Ligand-gated ion channel",
      "Which transporter mediates sodium-glucose uptake predominantly in the early proximal tubule?|SGLT2|NKCC2|ENaC",
      "Which enzyme converts fibrinogen to fibrin?|Thrombin|Plasmin|Renin"
    ]
  ]
};

// Explicit, question-specific equivalents for written recall only.
export const writtenAliases = {
  "What does regularization primarily reduce?": [
    "Over-fitting"
  ],
  "Which technique estimates gradients through a discrete stochastic node without differentiating the node?": [
    "REINFORCE algorithm"
  ],
  "Which split tunes hyperparameters?": [
    "Validation set"
  ],
  "Which loss is common for multiclass classification?": [
    "Cross-entropy",
    "Cross-entropy loss",
    "Cross entropy loss"
  ],
  "Which objective is used in variational inference?": [
    "Evidence lower bound"
  ],
  "What method rescales features to zero mean and unit variance?": [
    "Z-score standardization",
    "Z score standardization"
  ],
  "What metric is the harmonic mean of precision and recall?": [
    "F1",
    "F1-score",
    "F-score (beta=1)"
  ],
  "Which method reduces dimensionality using orthogonal directions of maximum variance?": [
    "Principal component analysis"
  ],
  "What divergence measures the expected log density ratio under its first distribution?": [
    "Kullback-Leibler divergence",
    "Kullback–Leibler divergence"
  ],
  "Which matrix decomposition uses singular vectors and singular values?": [
    "Singular value decomposition"
  ],
  "Which traversal of an unweighted graph finds shortest paths in edge count?": [
    "BFS",
    "Breadth first search"
  ],
  "Which data structure supports amortized near-constant union and find with path compression and union by rank?": [
    "Union-find",
    "Union find",
    "Disjoint set union",
    "DSU"
  ],
  "Which cells primarily carry oxygen?": [
    "Erythrocytes",
    "RBCs",
    "Red blood corpuscles"
  ],
  "Which cranial nerve is primarily responsible for smell?": [
    "Olfactory nerve",
    "CN I",
    "1"
  ],
  "Which cranial nerve innervates most muscles of facial expression?": [
    "Facial nerve",
    "CN VII",
    "7"
  ],
  "Which enzyme converts angiotensin I to angiotensin II?": [
    "Angiotensin-converting enzyme",
    "Angiotensin converting enzyme"
  ],
  "Which transporter is inhibited by loop diuretics in the thick ascending limb?": [
    "Na-K-2Cl cotransporter 2",
    "Sodium-potassium-chloride cotransporter 2"
  ],
  "Which pigment in red blood cells binds oxygen?": [
    "Haemoglobin",
    "Hb"
  ]
};

// Reviewed instructional notes; questions without notes still show their expected answer.
export const explanations = {
  "All cats are mammals. Is every cat a mammal?": "The premise explicitly includes every cat in the set of mammals.",
  "If A implies B and A is true, is B true?": "Modus ponens: a true antecedent of a true implication establishes its consequent.",
  "If A implies B and B is true, must A be true?": "No. Other conditions can establish B; the implication does not establish its converse.",
  "Exactly one of A and B is true. A is false. Is B true?": "Exactly one must be true, so the other proposition is true when A is false.",
  "If P implies Q and Q is false, what is P?": "Modus tollens: if P were true, Q would have to be true.",
  "If P implies Q and Q is true, is P necessarily true?": "A true consequent does not establish the antecedent.",
  "P implies Q, Q implies R, and R is false. What is P?": "If P were true, Q and then R would be true, contradicting the premise.",
  "If all A are B and some B are C, must some A be C?": "The B members that are C need not belong to A.",
  "Which split estimates generalization?": "A held-out test split estimates performance on unseen examples; it should not be used for tuning.",
  "Which split tunes hyperparameters?": "Validation data guides model selection while the test data remains held out.",
  "What does regularization primarily reduce?": "Regularization constrains model fitting to help reduce overfitting.",
  "Which metric is TP/(TP+FP)?": "Precision is the fraction of predicted positives that are actually positive.",
  "Which metric is TP/(TP+FN)?": "Recall is the fraction of actual positives that are detected.",
  "What metric is the harmonic mean of precision and recall?": "F1 = 2 × precision × recall / (precision + recall), when the denominator is nonzero.",
  "Which method reduces dimensionality using orthogonal directions of maximum variance?": "PCA projects data onto orthogonal principal components ordered by explained variance.",
  "Which operation converts logits into a categorical probability distribution?": "Softmax exponentiates and normalizes logits so the outputs sum to one.",
  "What term describes a shift in input distribution with unchanged conditional label distribution?": "Covariate shift changes P(X) while keeping P(Y|X) fixed.",
  "Python: len([1,2,3])?": "The list has three elements.",
  "Python: 7 // 2?": "Floor division rounds the quotient down to the nearest integer.",
  "Average lookup complexity of a Python dict?": "Hash-table lookup is typically constant time on average, although worst-case collisions can make it slower.",
  "Which data structure supports FIFO?": "A queue removes elements in the order they were inserted.",
  "Which data structure implements last-in-first-out access?": "A stack removes the most recently inserted element first.",
  "Which traversal of an unweighted graph finds shortest paths in edge count?": "Breadth-first search explores vertices by increasing distance from the starting vertex.",
  "What is the worst-case comparison time of merge sort?": "There are logarithmically many splitting levels, with linear merging work per level.",
  "Which transaction isolation anomaly reads data written by an uncommitted transaction?": "A dirty read observes changes that might later be rolled back."
};
