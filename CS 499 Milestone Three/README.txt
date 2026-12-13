CS 499 Milestone Three — Enhancement Two

Files
- enhanced_qlearning.py: revised training and evaluation functions.


How to integrate
1. In the original notebook, retain the maze setup and build_model() function.
2. Import the enhanced functions:
       from enhanced_qlearning import qtrain, play_game, completion_check
3. Train using one of the exploration profiles:
       history = qtrain(model, maze, n_epoch=1000,
                        max_memory=8 * maze.size, data_size=32,
                        target_update_freq=50,
                        exploration="balanced")
   Other profiles: exploration="aggressive" or exploration="patient".
4. Validate with:
       completion_check(model, maze)
