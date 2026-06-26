import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useDispatch } from 'react-redux'
import { AppDispatch } from '../../store'
import { setCode, setLanguage } from '../../store/editorSlice'

const ALGORITHMS = [
  {
    category: 'Sorting',
    icon: '↕',
    color: 'from-indigo-500 to-purple-600',
    items: [
      { name: 'Bubble Sort',    code: `def bubble_sort(arr):\n    n = len(arr)\n    for i in range(n):\n        for j in range(0, n-i-1):\n            if arr[j] > arr[j+1]:\n                arr[j], arr[j+1] = arr[j+1], arr[j]\n    return arr\n\nprint(bubble_sort([64, 34, 25, 12, 22, 11, 90]))` },
      { name: 'Selection Sort', code: `def selection_sort(arr):\n    for i in range(len(arr)):\n        min_idx = i\n        for j in range(i+1, len(arr)):\n            if arr[j] < arr[min_idx]:\n                min_idx = j\n        arr[i], arr[min_idx] = arr[min_idx], arr[i]\n    return arr\n\nprint(selection_sort([64, 25, 12, 22, 11]))` },
      { name: 'Insertion Sort', code: `def insertion_sort(arr):\n    for i in range(1, len(arr)):\n        key = arr[i]\n        j = i - 1\n        while j >= 0 and key < arr[j]:\n            arr[j + 1] = arr[j]\n            j -= 1\n        arr[j + 1] = key\n    return arr\n\nprint(insertion_sort([12, 11, 13, 5, 6]))` },
      { name: 'Merge Sort',     code: `def merge_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    mid = len(arr) // 2\n    left = merge_sort(arr[:mid])\n    right = merge_sort(arr[mid:])\n    return merge(left, right)\n\ndef merge(left, right):\n    result = []\n    i = j = 0\n    while i < len(left) and j < len(right):\n        if left[i] <= right[j]:\n            result.append(left[i]); i += 1\n        else:\n            result.append(right[j]); j += 1\n    result.extend(left[i:])\n    result.extend(right[j:])\n    return result\n\nprint(merge_sort([38, 27, 43, 3, 9, 82, 10]))` },
      { name: 'Quick Sort',     code: `def quick_sort(arr):\n    if len(arr) <= 1:\n        return arr\n    pivot = arr[len(arr) // 2]\n    left = [x for x in arr if x < pivot]\n    middle = [x for x in arr if x == pivot]\n    right = [x for x in arr if x > pivot]\n    return quick_sort(left) + middle + quick_sort(right)\n\nprint(quick_sort([3, 6, 8, 10, 1, 2, 1]))` },
    ],
  },
  {
    category: 'Searching',
    icon: '🔍',
    color: 'from-blue-500 to-cyan-600',
    items: [
      { name: 'Binary Search',  code: `def binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n\narr = [2, 3, 4, 10, 40]\nprint(binary_search(arr, 10))` },
      { name: 'Linear Search',  code: `def linear_search(arr, target):\n    for i, val in enumerate(arr):\n        if val == target:\n            return i\n    return -1\n\nprint(linear_search([10, 20, 80, 30, 60], 80))` },
    ],
  },
  {
    category: 'Graph Algorithms',
    icon: '🕸',
    color: 'from-green-500 to-teal-600',
    items: [
      { name: 'BFS', code: `from collections import deque\n\ndef bfs(graph, start):\n    visited = set()\n    queue = deque([start])\n    visited.add(start)\n    order = []\n    while queue:\n        node = queue.popleft()\n        order.append(node)\n        for neighbor in graph[node]:\n            if neighbor not in visited:\n                visited.add(neighbor)\n                queue.append(neighbor)\n    return order\n\ngraph = {0:[1,2], 1:[2], 2:[0,3], 3:[3]}\nprint(bfs(graph, 2))` },
      { name: 'DFS', code: `def dfs(graph, start, visited=None):\n    if visited is None:\n        visited = set()\n    visited.add(start)\n    print(start, end=' ')\n    for neighbor in graph[start]:\n        if neighbor not in visited:\n            dfs(graph, neighbor, visited)\n    return visited\n\ngraph = {0:[1,2], 1:[2], 2:[0,3], 3:[3]}\ndfs(graph, 2)` },
    ],
  },
  {
    category: 'Recursion',
    icon: '🌀',
    color: 'from-orange-500 to-red-600',
    items: [
      { name: 'Fibonacci',  code: `def fibonacci(n):\n    if n <= 1:\n        return n\n    return fibonacci(n-1) + fibonacci(n-2)\n\nfor i in range(10):\n    print(f"fib({i}) = {fibonacci(i)}")` },
      { name: 'Factorial',  code: `def factorial(n):\n    if n <= 1:\n        return 1\n    return n * factorial(n - 1)\n\nfor i in range(1, 11):\n    print(f"{i}! = {factorial(i)}")` },
      { name: 'Tower of Hanoi', code: `def hanoi(n, source, target, auxiliary):\n    if n == 1:\n        print(f"Move disk 1 from {source} to {target}")\n        return\n    hanoi(n-1, source, auxiliary, target)\n    print(f"Move disk {n} from {source} to {target}")\n    hanoi(n-1, auxiliary, target, source)\n\nhanoi(3, 'A', 'C', 'B')` },
    ],
  },
  {
    category: 'Data Structures',
    icon: '🏗',
    color: 'from-pink-500 to-rose-600',
    items: [
      { name: 'Linked List',  code: `class Node:\n    def __init__(self, data):\n        self.data = data\n        self.next = None\n\nclass LinkedList:\n    def __init__(self):\n        self.head = None\n\n    def append(self, data):\n        new_node = Node(data)\n        if not self.head:\n            self.head = new_node\n            return\n        curr = self.head\n        while curr.next:\n            curr = curr.next\n        curr.next = new_node\n\n    def display(self):\n        curr = self.head\n        elements = []\n        while curr:\n            elements.append(curr.data)\n            curr = curr.next\n        print(" -> ".join(map(str, elements)))\n\nll = LinkedList()\nfor i in [1, 2, 3, 4, 5]:\n    ll.append(i)\nll.display()` },
      { name: 'Stack',       code: `class Stack:\n    def __init__(self):\n        self.items = []\n\n    def push(self, item):\n        self.items.append(item)\n        print(f"Pushed: {item}")\n\n    def pop(self):\n        if not self.is_empty():\n            item = self.items.pop()\n            print(f"Popped: {item}")\n            return item\n\n    def peek(self):\n        return self.items[-1] if self.items else None\n\n    def is_empty(self):\n        return len(self.items) == 0\n\ns = Stack()\ns.push(1); s.push(2); s.push(3)\nprint("Top:", s.peek())\ns.pop(); s.pop()` },
      { name: 'Queue',       code: `from collections import deque\n\nclass Queue:\n    def __init__(self):\n        self.items = deque()\n\n    def enqueue(self, item):\n        self.items.append(item)\n        print(f"Enqueued: {item}")\n\n    def dequeue(self):\n        if self.items:\n            item = self.items.popleft()\n            print(f"Dequeued: {item}")\n            return item\n\nq = Queue()\nq.enqueue(10); q.enqueue(20); q.enqueue(30)\nq.dequeue(); q.dequeue()` },
    ],
  },
  {
    category: 'Dynamic Programming',
    icon: '⚡',
    color: 'from-violet-500 to-purple-600',
    items: [
      { name: 'Fibonacci Memoized', code: `def fib_memo(n, memo={}):\n    if n in memo:\n        return memo[n]\n    if n <= 1:\n        return n\n    memo[n] = fib_memo(n-1, memo) + fib_memo(n-2, memo)\n    return memo[n]\n\nfor i in range(15):\n    print(f"fib({i}) = {fib_memo(i)}")` },
      { name: 'Knapsack 0/1',       code: `def knapsack(weights, values, capacity):\n    n = len(weights)\n    dp = [[0] * (capacity + 1) for _ in range(n + 1)]\n    for i in range(1, n + 1):\n        for w in range(capacity + 1):\n            dp[i][w] = dp[i-1][w]\n            if weights[i-1] <= w:\n                dp[i][w] = max(dp[i][w], dp[i-1][w-weights[i-1]] + values[i-1])\n    return dp[n][capacity]\n\nweights = [2, 3, 4, 5]\nvalues  = [3, 4, 5, 6]\ncapacity = 8\nprint("Max value:", knapsack(weights, values, capacity))` },
    ],
  },
]

export default function AlgorithmLibrary() {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const openAlgorithm = (code: string) => {
    dispatch(setCode(code))
    dispatch(setLanguage('python'))
    navigate('/editor')
  }

  const filtered = ALGORITHMS.filter((cat) => {
    if (selectedCategory && cat.category !== selectedCategory) return false
    if (search) {
      return cat.items.some((item) =>
        item.name.toLowerCase().includes(search.toLowerCase())
      )
    }
    return true
  })

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-white border-opacity-5 bg-surface-800 bg-opacity-50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => navigate('/')} className="btn-ghost text-sm">← Back</button>
          <div className="w-px h-5 bg-white bg-opacity-10" />
          <span className="font-bold text-white">Algorithm Library</span>
          <div className="ml-auto flex items-center gap-3">
            <input
              type="search"
              placeholder="Search algorithms..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field w-48 text-sm py-1.5"
            />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => setSelectedCategory(null)}
            className={`tag px-3 py-1.5 transition-all ${!selectedCategory ? 'bg-primary-600 text-white' : 'bg-surface-700 text-gray-400 hover:bg-surface-600'}`}
          >
            All
          </button>
          {ALGORITHMS.map((cat) => (
            <button
              key={cat.category}
              onClick={() => setSelectedCategory(selectedCategory === cat.category ? null : cat.category)}
              className={`tag px-3 py-1.5 transition-all ${selectedCategory === cat.category ? 'bg-primary-600 text-white' : 'bg-surface-700 text-gray-400 hover:bg-surface-600'}`}
            >
              {cat.icon} {cat.category}
            </button>
          ))}
        </div>

        {/* Algorithm cards */}
        <div className="space-y-10">
          {filtered.map((cat) => (
            <div key={cat.category}>
              <h2 className="flex items-center gap-3 text-xl font-bold text-white mb-5">
                <span className={`w-9 h-9 rounded-xl bg-gradient-to-br ${cat.color} flex items-center justify-center text-base`}>
                  {cat.icon}
                </span>
                {cat.category}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {cat.items
                  .filter((item) => !search || item.name.toLowerCase().includes(search.toLowerCase()))
                  .map((item, i) => (
                    <motion.div
                      key={item.name}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="glass-panel p-4 hover:border-primary-500 hover:border-opacity-30 transition-all group"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="font-semibold text-white text-sm">{item.name}</h3>
                        <span className="tag bg-surface-600 text-gray-400 text-xs">Python</span>
                      </div>
                      <pre className="text-xs text-gray-500 font-mono bg-surface-800 rounded-lg p-3 overflow-hidden max-h-24 leading-relaxed">
                        {item.code.slice(0, 150)}...
                      </pre>
                      <button
                        onClick={() => openAlgorithm(item.code)}
                        className="btn-primary w-full justify-center mt-3 py-1.5 text-xs group-hover:bg-primary-500"
                      >
                        ▶ Visualize
                      </button>
                    </motion.div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
