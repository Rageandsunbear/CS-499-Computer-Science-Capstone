"""
Python script converted from Griffith_Hayden_ProjectTwoMilestone.ipynb.
Notebook code cells are included in their original order; cell outputs are omitted.
Jupyter-only commands were removed or converted to comments.
The original TreasureMaze.py and GameExperience.py files are still required.
"""

# Notebook setup cell omitted: install dependencies separately if needed.

# ============ Original notebook code cell 2 ============
from __future__ import print_function
import os, sys, time, datetime, json, random
import numpy as np
os.environ["CUDA_VISIBLE_DEVICES"] = "-1"
import tensorflow as tf
from tensorflow.keras.models import clone_model
from keras.models import Sequential
from keras.layers import Dense, Activation, PReLU
from keras.optimizers import SGD , Adam, RMSprop
import matplotlib.pyplot as plt
from TreasureMaze import TreasureMaze
from GameExperience import GameExperience
# Removed Jupyter magic: %matplotlib inline

# ============ Original notebook code cell 3 ============
maze = np.array([
    [ 1.,  0.,  1.,  1.,  1.,  1.,  1.,  1.],
    [ 1.,  0.,  1.,  1.,  1.,  0.,  1.,  1.],
    [ 1.,  1.,  1.,  1.,  0.,  1.,  0.,  1.],
    [ 1.,  1.,  1.,  0.,  1.,  1.,  1.,  1.],
    [ 1.,  1.,  0.,  1.,  1.,  1.,  1.,  1.],
    [ 1.,  1.,  1.,  0.,  1.,  0.,  0.,  0.],
    [ 1.,  1.,  1.,  0.,  1.,  1.,  1.,  1.],
    [ 1.,  1.,  1.,  1.,  0.,  1.,  1.,  1.]
])

# ============ Original notebook code cell 4 ============
def show(qmaze):
    plt.grid('on')
    nrows, ncols = qmaze.maze.shape
    ax = plt.gca()
    ax.set_xticks(np.arange(0.5, nrows, 1))
    ax.set_yticks(np.arange(0.5, ncols, 1))
    ax.set_xticklabels([])
    ax.set_yticklabels([])
    canvas = np.copy(qmaze.maze)
    for row,col in qmaze.visited:
        canvas[row,col] = 0.6
    pirate_row, pirate_col, _ = qmaze.state
    canvas[pirate_row, pirate_col] = 0.3   # pirate cell
    canvas[nrows-1, ncols-1] = 0.9 # treasure cell
    img = plt.imshow(canvas, interpolation='none', cmap='gray')
    return img

# ============ Original notebook code cell 5 ============
LEFT = 0
UP = 1
RIGHT = 2
DOWN = 3


# Exploration factor
epsilon = 1.0
epsilon_min = 0.05
epsilon_decay = 0.995
patience = 10

# Actions dictionary
actions_dict = {
    LEFT: 'left',
    UP: 'up',
    RIGHT: 'right',
    DOWN: 'down',
}

num_actions = len(actions_dict)

# ============ Original notebook code cell 6 ============
qmaze = TreasureMaze(maze)
canvas, reward, game_over = qmaze.act(DOWN)
print("reward=", reward)
show(qmaze)

# ============ Original notebook code cell 7 ============
def play_game(model, qmaze, pirate_cell, max_steps=None):
    qmaze.reset(pirate_cell)
    envstate = qmaze.observe()
    steps = 0
    if max_steps is None:
        max_steps = qmaze.maze.size * 4  # safety cutoff

    while steps < max_steps:
        state = np.asarray(envstate, dtype=np.float32)
        if state.ndim == 1:
            state = np.expand_dims(state, axis=0)

        q_values = model(state, training=False).numpy()
        action = np.argmax(q_values[0])

        envstate, reward, game_status = qmaze.act(action)
        steps += 1

        if game_status == 'win':
            return True
        elif game_status == 'lose':
            return False

    return False  # timed out with no result

# ============ Original notebook code cell 8 ============
def completion_check(model, maze_or_qmaze, max_steps=None):
    # Accept either raw numpy maze or TreasureMaze instance
    if isinstance(maze_or_qmaze, TreasureMaze):
        qmaze = maze_or_qmaze
    else:
        qmaze = TreasureMaze(maze_or_qmaze)

    for cell in qmaze.free_cells:
        if not qmaze.valid_actions(cell):
            continue
        if not play_game(model, qmaze, cell, max_steps=max_steps):
            return False
    return True

# ============ Original notebook code cell 9 ============
def build_model(maze):
    model = Sequential()
    model.add(Dense(maze.size, input_shape=(maze.size,)))
    model.add(PReLU())
    model.add(Dense(maze.size))
    model.add(PReLU())
    model.add(Dense(num_actions))
    model.compile(optimizer='adam', loss='mse')
    return model

# ============ Original notebook code cell 10 ============
loss_fn = tf.keras.losses.MeanSquaredError()
optimizer = tf.keras.optimizers.Adam()

@tf.function
def train_step(x, y):
    with tf.GradientTape() as tape:
        q_values = model(x, training=True)
        loss = loss_fn(y, q_values)
    grads = tape.gradient(loss, model.trainable_variables)
    optimizer.apply_gradients(zip(grads, model.trainable_variables))
    return loss

# ============ Original notebook code cell 11 ============
def qtrain(model, maze, **opt):
    # exploration factor
    global epsilon 
    
    # Number of epochs
    n_epoch = opt.get('n_epoch', 15000)
    
    # Maximum meory to store episodes
    max_memory = opt.get('max_memory', 1000)
    
    # Maximum data size for training
    data_size = opt.get('data_size', 50)
    
    # Frequency of target network updates
    target_update_freq = opt.get('target_update_freq', 50)
    
    # Start time
    start_time = datetime.datetime.now()
    
    # Construct environment/game from numpy array: maze (see argument above)
    qmaze = TreasureMaze(maze)
    
    # Target Network to better guide training
    with tf.device('/CPU:0'):
        target_model = clone_model(model)
        target_model.set_weights(model.get_weights())
    
    # Initialize experience replay object
    experience = GameExperience(model, target_model, max_memory=max_memory)

    win_history = [] # history of win/lose game
    hsize = qmaze.maze.size // 2 #history window size
    win_rate = 0.0
    
   # =============START_HERE================
    for epoch in range(n_epoch):
        # Reset at a random free cell and observe initial state.
        agent_cell = random.choice(qmaze.free_cells)
        qmaze.reset(agent_cell)
        envstate = qmaze.observe()

        game_status = 'not_over'
        epoch_losses = []

        while game_status == 'not_over':
            previous_envstate = envstate
            valid_actions = qmaze.valid_actions()

            # Explore with random valid actions, else exploit predicted best action.
            if valid_actions and np.random.rand() < epsilon:
                action = random.choice(valid_actions)
            else:
                q_values = np.asarray(experience.predict(previous_envstate), dtype=np.float32)
                if q_values.ndim >= 2:
                    action_scores = q_values[0]
                else:
                    action_scores = q_values.reshape(-1)

                if valid_actions:
                    # Guard against odd prediction shapes by penalizing out-of-range actions.
                    action = max(valid_actions, key=lambda a: action_scores[a] if a < action_scores.size else -np.inf)
                else:
                    action = int(np.argmax(action_scores))

            envstate, reward, game_status = qmaze.act(action)

            # Track wins and losses.
            if game_status == 'win':
                win_history.append(1)
            elif game_status == 'lose':
                win_history.append(0)

            # Store episode in replay memory.
            episode = [previous_envstate, action, reward, envstate, game_status]
            experience.remember(episode)

            # Train model from replay samples.
            inputs, targets = experience.get_data(data_size)
            inputs = np.asarray(inputs, dtype=np.float32)
            targets = np.asarray(targets, dtype=np.float32)
            batch_loss = train_step(inputs, targets)
            epoch_losses.append(float(batch_loss.numpy()))

        if (epoch + 1) % target_update_freq == 0:
            target_model.set_weights(model.get_weights())

        loss = float(np.mean(epoch_losses)) if epoch_losses else 0.0
        n_episodes = len(win_history)

        # Win rate over last hsize completed games.
        if len(win_history) >= hsize:
            win_rate = sum(win_history[-hsize:]) / hsize
        else:
            win_rate = sum(win_history) / max(1, len(win_history))

        # Print the epoch, loss, episode, win count, win rate, and time for each epoch
        dt = datetime.datetime.now() - start_time
        t = format_time(dt.total_seconds())
        print("Epoch: {:03d}/{:d} | Loss: {:.4f} | Episodes: {:d} | Win count: {:d} | Win rate: {:.3f} | time: {}".format(
            epoch, n_epoch-1, loss, n_episodes, sum(win_history), win_rate, t))

        # Check if training has exhausted all free cells and if in all
        # cases the agent won
        if win_rate > 0.9:
            epsilon = 0.05
        else:
            epsilon = max(epsilon * epsilon_decay, epsilon_min)
    
        if win_rate >= 0.999 and completion_check(model, maze):
            print(f"Reached 100% win rate at epoch {epoch}")
            break

    total_time = format_time((datetime.datetime.now() - start_time).total_seconds())
    print("Training complete in:", total_time)


# This is a small utility for printing readable time strings:
def format_time(seconds):
    if seconds < 400:
        s = float(seconds)
        return "%.1f seconds" % (s,)
    elif seconds < 4000:
        m = seconds / 60.0
        return "%.2f minutes" % (m,)
    else:
        h = seconds / 3600.0
        return "%.2f hours" % (h,)

# ============ Original notebook code cell 12 ============
qmaze = TreasureMaze(maze)
show(qmaze)

# ============ Original notebook code cell 13 ============
model = build_model(maze)
qtrain(model, maze, n_epoch=1000, max_memory=8*maze.size, data_size=32, target_update_freq=50)

# ============ Original notebook code cell 14 ============
completion_check(model, qmaze)
show(qmaze)

# ============ Original notebook code cell 15 ============
pirate_start = (0, 0)
play_game(model, qmaze, pirate_start)
show(qmaze)
