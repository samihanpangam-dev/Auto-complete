class TrieNode:
    __slots__ = ("children", "top_k")

    def __init__(self):
        self.children = {}   # maps character -> next TrieNode
        self.top_k = []      # stores top K (word, count) tuples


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

            # Works without sorting ONLY because count_1w.txt is pre-sorted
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


# --- Load dataset and test ---
def load_dataset(filepath):
    dataset = []
    with open(filepath, "r", encoding="utf-8") as file:
        for line in file:
            parts = line.strip().split()
            if len(parts) == 2:
                dataset.append((parts[0].lower(), int(parts[1])))
    return dataset


if __name__ == "__main__":
    words_data = load_dataset("count_1w.txt")

    trie = AutocompleteTrie(k=5)
    for entry in words_data:
        trie.insert(entry)

    prefix = "a"
    results, ops = trie.search(prefix)
    print(f"Prefix: '{prefix}' | Nodes visited: {ops}")
    for word, count in results:
        print(f"  {word} ({count:,})")
