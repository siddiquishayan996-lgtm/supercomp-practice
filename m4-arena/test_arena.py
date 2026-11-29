"""python -m unittest -v  (run from m4-arena/)"""
import random
import unittest

import arena


class ArenaTests(unittest.TestCase):
    def test_board_is_fair_and_connected(self):
        for seed in range(20):
            walls, cells = arena.make_board(random.Random(seed))
            self.assertTrue(arena.connected(walls))
            self.assertEqual({arena.mirror(w) for w in walls}, walls)
            self.assertEqual({arena.mirror(c) for c in cells}, cells)
            self.assertFalse(walls & cells)

    def test_smart_bot_beats_random_without_faults(self):
        for seed in (1, 2):
            r = arena.play(["bots/smart_bot.py", "bots/random_bot.py"], seed)
            self.assertEqual(r.winner, 0)
            self.assertEqual(r.faults[0], 0)

    def test_broken_bot_only_forfeits_moves(self):
        r = arena.play(["bots/greedy_bot.py", "fixtures/crash_bot.py"], 5)
        self.assertEqual(r.winner, 0)
        self.assertEqual(r.faults[1], arena.TURNS + 1)


if __name__ == "__main__":
    unittest.main()
