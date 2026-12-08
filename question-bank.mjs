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

// Instructional notes for every fixed question; medical content requires independent review.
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
  "Which transaction isolation anomaly reads data written by an uncommitted transaction?": "A dirty read observes changes that might later be rolled back.",
  "If today is Monday, what day is tomorrow?": "Monday is followed by Tuesday.",
  "Which is larger: 9 or 4?": "9 exceeds 4 by five.",
  "Which does not belong: apple, pear, chair?": "Apple and pear are fruits; a chair is furniture.",
  "A box contains only blue balls. What color is a drawn ball?": "Every ball in the box is blue, so any drawn ball must be blue.",
  "A tray holds only red cups. What color is any cup from the tray?": "The tray contains exclusively red cups.",
  "A arrives before B. Who arrives first?": "The stated arrival order puts A first.",
  "Which is the only even number: 3, 6, 9?": "6 is divisible by 2 without remainder, unlike 3 and 9.",
  "A is left of B. Which is farther left?": "The given relation places A farther left than B.",
  "A door is either open or closed. It is not open. What is it?": "Under the stated two-state assumption, ruling out open leaves closed.",
  "All squares are rectangles. Must a square be a rectangle?": "A square has four right angles and therefore satisfies the definition of a rectangle.",
  "Some birds cannot fly. Does this mean no birds fly?": "The existence of some non-flying birds does not rule out other birds that fly.",
  "A is taller than B; B is taller than C. Who is tallest?": "The ordering is A taller than B taller than C.",
  "If no dogs are reptiles, can a dog be a reptile?": "The premise excludes dogs from the set of reptiles.",
  "All roses are plants. No plants are machines. Can a rose be a machine?": "A rose belongs to the plant set, which is disjoint from the machine set.",
  "If X is larger than Y and Y is larger than Z, which is smallest?": "The ordering X > Y > Z places Z last.",
  "A rule requires both a ticket and ID. A person has no ID. Do they satisfy the rule?": "Both conditions are required; missing ID is sufficient to fail the rule.",
  "Exactly one of two lights is on. The first is on. What is the second?": "Exactly one light is on, so the second must be off.",
  "Every member of group X is in group Y. Sam is not in Y. Is Sam in X?": "If Sam belonged to X, Sam would also belong to Y, contradicting the premise.",
  "All A are B and no B are C. Can an A be C?": "An A must be a B, and no B can belong to C.",
  "Exactly two of three switches are on. One is off. How many others are on?": "Since one of the three switches is off, the other two must account for the two on switches.",
  "Some A are B and all B are C. Are some A necessarily C?": "At least one A is a B, and every such B is a C.",
  "No A are B; some C are A. Are some C necessarily not B?": "The C members that are A cannot be B because A and B are disjoint.",
  "P and Q cannot both be true. P is true. What is Q?": "With P true, Q must be false to satisfy the restriction.",
  "A is before B, C is after B, D is before A. Which comes first?": "The order is D, A, B, C.",
  "Exactly one of P, Q and R is true. P and Q are false. What is R?": "Only R remains to satisfy the requirement that exactly one proposition is true.",
  "If P or Q is true and P is false, what is Q?": "At least one proposition is true; if P is false, Q must be true.",
  "Not every A is B means what?": "The negation of a universal assertion requires at least one counterexample.",
  "P implies Q and Q implies R. P is true. What is R?": "The implications establish Q and then R from P.",
  "Exactly one of P and Q is true; Q and R have equal truth values. P is true. What is R?": "P being true makes Q false, and R has the same truth value as Q.",
  "P and Q have opposite truth values; Q and R also have opposite truth values. If R is true, what is P?": "Two reversals of truth value make P and R equal.",
  "Neither P nor Q is true. What is the truth value of P or Q?": "A disjunction is false when both operands are false.",
  "P implies Q. Q implies P. P is false. What is Q?": "If Q were true, the implication Q to P would force P to be true, contradicting the premise.",
  "What does ML stand for?": "ML abbreviates machine learning, the study of methods that learn patterns from data.",
  "Which task predicts a numeric value?": "Regression predicts a numerical target, such as a price.",
  "Which task assigns labels?": "Classification predicts a category from a set of possible labels.",
  "What does CNN stand for?": "A convolutional neural network uses learned convolutional filters to process structured inputs.",
  "Which is an example of unlabeled learning?": "Clustering groups observations without requiring target labels.",
  "What does NLP stand for?": "Natural language processing concerns computational analysis and generation of human language.",
  "What type of learning uses labeled examples?": "Supervised learning uses examples paired with target outputs.",
  "What task groups similar unlabeled observations?": "Clustering identifies groups based on patterns or similarities in the inputs.",
  "What is the usual term for a model input variable?": "Features are variables supplied as inputs to a model.",
  "What is one complete pass through the training dataset called?": "An epoch is one complete traversal of the training dataset.",
  "Which activation outputs values between zero and one?": "The logistic sigmoid maps finite real inputs into the open interval between zero and one.",
  "What method rescales features to zero mean and unit variance?": "Subtracting the mean and dividing by a nonzero standard deviation produces standardized values.",
  "What is the fraction of actual negatives correctly classified called?": "Specificity is TN divided by TN plus FP.",
  "Which optimizer uses adaptive first and second moment estimates?": "Adam uses exponential moving estimates of gradients and squared gradients to adapt updates.",
  "What problem occurs when training performance is high but held-out performance is poor due to excessive fitting?": "Overfitting occurs when a model fits training-specific patterns that do not generalize.",
  "Which method reduces variance by averaging models?": "Bagging averages models fitted to bootstrap samples to reduce variance.",
  "What can cause optimistic evaluation?": "Leakage introduces information unavailable at prediction time or contaminates evaluation, making measured performance too optimistic.",
  "What does dropout randomly deactivate during training?": "Dropout randomly masks activations during training to reduce reliance on particular units.",
  "Which loss is common for multiclass classification?": "Cross entropy penalizes low predicted probability assigned to the target class.",
  "Which method trains trees sequentially to correct prior errors?": "Boosting builds successive learners to improve the ensemble, often by fitting residuals or reweighted errors.",
  "Which regularizer adds the sum of absolute parameter values to the loss?": "L1 regularization adds a penalty proportional to the sum of absolute parameter values.",
  "Which technique bounds the gradient norm?": "Gradient clipping limits gradient magnitude, for example by rescaling a gradient whose norm exceeds a threshold.",
  "Which technique estimates gradients through a discrete stochastic node without differentiating the node?": "REINFORCE uses the score-function estimator to estimate gradients from sampled outcomes without differentiating through the discrete sample.",
  "What does importance sampling correct for?": "Importance weights adjust expectations under a proposal distribution toward those under a target distribution, subject to support conditions.",
  "Which objective is used in variational inference?": "The evidence lower bound is an optimizable lower bound on the log marginal likelihood.",
  "What does calibration compare?": "Calibration assesses whether predicted probabilities agree with observed outcome frequencies.",
  "Which technique computes gradients using reverse-mode differentiation?": "Backpropagation applies the chain rule in reverse through the computation graph.",
  "What divergence measures the expected log density ratio under its first distribution?": "KL divergence from P to Q is the expectation under P of log(p/q), when defined.",
  "Which estimator differentiates a sampled continuous latent variable through a deterministic transform of independent noise?": "Reparameterization expresses the sample as a differentiable function of parameters and parameter-independent noise.",
  "Which learning paradigm updates a target policy while sampling from a different behavior policy?": "Off-policy learning can use data generated by a behavior policy different from the policy being learned.",
  "Which matrix decomposition uses singular vectors and singular values?": "Singular value decomposition factors a matrix into left and right singular vectors and nonnegative singular values.",
  "Python: 2 ** 3?": "Exponentiation multiplies 2 by itself three times, giving 8.",
  "Python: type([]).__name__?": "Square brackets create a list; its type name is list.",
  "Which keyword defines a Python function?": "The def keyword begins a function definition.",
  "Python: len('abc')?": "The string contains three characters.",
  "Python: 5 - 2?": "Subtracting 2 from 5 gives 3.",
  "Python: len((1, 2))?": "The tuple contains two elements.",
  "Which Python keyword introduces a conditional branch before any elif?": "An if statement introduces the first conditional branch.",
  "Python: type(42).__name__?": "The literal 42 is an integer.",
  "Python: 4 == 4?": "The equality operator compares the two identical integer values.",
  "Python: bool([])?": "Empty containers are false in Python truth-value testing.",
  "Python: list(range(3))?": "range(3) yields 0, 1 and 2; the stop value is excluded.",
  "Python: 10 % 3?": "The remainder after dividing 10 by 3 is 1.",
  "Which structure stores unique hashable elements?": "A set stores distinct hashable elements.",
  "Python: abs(-7)?": "Absolute value returns the magnitude without the negative sign.",
  "Python: sum([2, 3, 4])?": "Adding 2, 3 and 4 gives 9.",
  "Python: [10, 20, 30][-1]?": "Index -1 selects the last list element.",
  "Which Python keyword handles an exception after try?": "An except clause handles exceptions raised within the associated try block.",
  "Python: len(set([1, 1, 2]))?": "The set removes the duplicate 1, leaving two distinct elements.",
  "Worst-case time of binary search on a sorted array?": "Binary search halves the remaining sorted search interval at each step.",
  "Which protocol enables Python with statements?": "A context manager provides entry and exit behavior for a with statement.",
  "Which method advances an iterator?": "The iterator protocol uses __next__ to return the next value or raise StopIteration.",
  "Which Python special method initializes an instance after allocation?": "__init__ initializes the instance after __new__ has created it.",
  "Which concurrency issue occurs when threads wait indefinitely for resources held by one another?": "Deadlock can occur when participants wait indefinitely on resources held by each other.",
  "Python: what does a generator yield lazily?": "A generator produces values on demand as iteration advances, rather than constructing all results at once.",
  "Python: what does a descriptor's __get__ customize?": "A descriptor's __get__ method participates in resolving attribute access.",
  "What does a Python coroutine require to progress when suspended?": "A suspended coroutine must be resumed to execute more of its body.",
  "Which property makes a transaction appear indivisible?": "Atomicity makes a transaction all-or-nothing rather than partially applied.",
  "What does a Bloom filter permit?": "A standard Bloom filter may report an absent item as present, but does not miss inserted items when correctly used without deletion.",
  "What term describes an operation that can be repeated without changing the result beyond the first application?": "Idempotence means repeating an operation has the same effect as applying it once.",
  "Which consistency model requires operations to appear to occur atomically between invocation and response while respecting real-time order?": "Linearizability requires each operation to appear to take effect at an instant within its invocation-response interval.",
  "Which Python special method creates a new instance before initialization?": "__new__ creates and returns an instance before initialization.",
  "Which data structure supports amortized near-constant union and find with path compression and union by rank?": "Disjoint-set union with both optimizations has amortized inverse-Ackermann time per operation.",
  "Which organ pumps blood?": "The heart contracts to propel blood through the pulmonary and systemic circulations.",
  "Which organ primarily exchanges oxygen and carbon dioxide?": "Gas exchange occurs across the alveolar-capillary interface in the lungs.",
  "Which tissue connects muscle to bone?": "Tendons attach muscles to bones and transmit muscular force.",
  "Which organ produces bile?": "The liver produces bile; the gallbladder stores and concentrates it.",
  "Which blood components help clotting?": "Platelets adhere and aggregate at injury sites, contributing to primary hemostasis.",
  "Which organ is primarily responsible for conscious thought?": "Conscious thought depends on brain networks, particularly cortical and associated subcortical systems.",
  "Which bones protect the heart and lungs in the chest?": "The rib cage surrounds and helps protect thoracic organs.",
  "Which organ stores urine before urination?": "The urinary bladder stores urine until it is expelled.",
  "Which pigment in red blood cells binds oxygen?": "Hemoglobin contains heme groups whose iron binds oxygen reversibly.",
  "Which organ is primarily responsible for hearing?": "The ear converts sound vibrations into neural signals that the brain interprets.",
  "Which cells primarily carry oxygen?": "Red blood cells contain hemoglobin and are specialized for transporting oxygen.",
  "Which organ filters blood to form urine?": "The kidneys filter plasma and modify the filtrate to form urine.",
  "Which part of the neuron usually carries signals away from the cell body?": "An axon typically carries action potentials away from the neuronal cell body.",
  "Which hormone is produced by pancreatic beta cells?": "Pancreatic beta cells synthesize and secrete insulin.",
  "Which vessels carry blood away from the heart?": "Arteries are defined by carrying blood away from the heart, not by oxygen content.",
  "Which chamber pumps blood into the aorta?": "The left ventricle ejects blood through the aortic valve into systemic circulation.",
  "Which vitamin is needed for normal synthesis of several clotting factors?": "Vitamin K supports gamma-carboxylation needed for normal function of several coagulation proteins.",
  "Which hormone primarily raises blood glucose by stimulating hepatic glucose output during fasting?": "Glucagon promotes hepatic glycogen breakdown and gluconeogenesis, supporting blood glucose during fasting.",
  "Which structure separates the thoracic and abdominal cavities?": "The diaphragm forms a muscular partition between the chest and abdominal cavities.",
  "Which cell type forms myelin in the peripheral nervous system?": "Schwann cells myelinate axons in the peripheral nervous system; oligodendrocytes do so in the central nervous system.",
  "Which hormone lowers blood glucose?": "Insulin promotes glucose uptake in insulin-sensitive tissues and reduces hepatic glucose production.",
  "Which cells produce antibodies?": "Plasma cells are differentiated B cells specialized in antibody secretion.",
  "Which part of the nephron is the main site of glucose reabsorption?": "Most filtered glucose is normally reabsorbed in the proximal tubule.",
  "Which cranial nerve is primarily responsible for smell?": "The olfactory nerve is cranial nerve I and carries olfactory information.",
  "Which electrolyte is the main extracellular cation?": "Sodium is the predominant positively charged ion in extracellular fluid.",
  "Which cranial nerve innervates most muscles of facial expression?": "The facial nerve, cranial nerve VII, supplies most muscles of facial expression.",
  "Which ion is the major intracellular cation?": "Potassium is the predominant positively charged ion inside cells.",
  "Which nephron structure filters plasma into Bowman's space?": "The glomerular capillary filtration barrier allows plasma ultrafiltrate into Bowman's space.",
  "Which immunoglobulin class predominates in normal human serum?": "IgG is the most abundant immunoglobulin class in normal serum.",
  "Which acid-base disorder has a primary rise in arterial carbon dioxide?": "A primary rise in arterial carbon dioxide increases carbonic acid and lowers pH, producing respiratory acidosis.",
  "Which acid-base disorder has primary low bicarbonate?": "Metabolic acidosis is an acid-base disturbance characterized by a primary reduction in bicarbonate.",
  "Which immunoglobulin crosses the placenta most efficiently?": "Maternal IgG crosses the placenta via receptor-mediated transport, providing passive immunity.",
  "Which enzyme converts angiotensin I to angiotensin II?": "ACE catalyzes conversion of angiotensin I into angiotensin II.",
  "Which cardiac phase normally starts after the aortic valve closes?": "Once the aortic valve closes, ventricular pressure falls while both valves are closed, so ventricular volume is initially unchanged.",
  "Which transporter is inhibited by loop diuretics in the thick ascending limb?": "Loop diuretics inhibit the sodium-potassium-two-chloride cotransporter in the thick ascending limb.",
  "Which enzyme catalyzes hydration of carbon dioxide in erythrocytes?": "Carbonic anhydrase accelerates the reversible reaction between carbon dioxide and water, supporting bicarbonate formation.",
  "Which complement protein is cleaved into C3a and C3b?": "C3 convertase cleaves complement C3 into C3a and C3b.",
  "Which receptor class mediates insulin signaling at the cell surface?": "The insulin receptor has intrinsic tyrosine kinase activity triggered by ligand binding.",
  "Which transporter mediates sodium-glucose uptake predominantly in the early proximal tubule?": "SGLT2 mediates most filtered glucose reabsorption in the early proximal tubule by coupling glucose uptake to sodium transport.",
  "Which enzyme converts fibrinogen to fibrin?": "Thrombin cleaves fibrinogen to form fibrin, which contributes to the clot mesh."
};
