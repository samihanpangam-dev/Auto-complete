class TrieNode:
    __slots__ = ("children", "top_k")

    def __init__(self):
        self.children = {}
        self.top_k = []


class AutocompleteTrie:
    def __init__(self, k=5):
        self.root = TrieNode()
        self.k = k

    def insert(self, entry):
        word, _ = entry
        curr = self.root
        for ch in word:
            if ch not in curr.children:
                curr.children[ch] = TrieNode()
            curr = curr.children[ch]
            if len(curr.top_k) < self.k:
                curr.top_k.append(entry)

    def search(self, prefix):
        prefix = prefix.lower().strip()
        if not prefix:
            return [], 0
        curr = self.root
        nodes_visited = 0
        for ch in prefix:
            nodes_visited += 1
            if ch not in curr.children:
                return [], nodes_visited
            curr = curr.children[ch]
        return curr.top_k, nodes_visited


def load_dataset(filepath="count_1w.txt"):
    dataset = []
    with open(filepath, "r", encoding="utf-8") as file:
        for line in file:
            parts = line.strip().split()
            if len(parts) == 2:
                dataset.append((parts[0].lower(), int(parts[1])))
    return dataset


def brute_force_search(dataset, prefix, k=5):
    prefix = prefix.lower().strip()
    if not prefix:
        return [], 0

    matches = []
    words_checked = 0
    for word, count in dataset:
        words_checked += 1
        if word.startswith(prefix) and len(matches) < k:
            matches.append((word, count))
        elif len(matches) == k:
            break

    return matches, words_checked
