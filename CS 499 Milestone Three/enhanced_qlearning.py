"""
CS 499 Milestone Three - Enhancement Two
Enhanced Deep Q-Learning training loop for the Pirate Treasure Maze.

This module is designed to work with the original course files:
    TreasureMaze.py
    GameExperience.py

Keep those two original files beside this module. The enhanced qtrain()
retains the original environment and experience-replay interfaces while
adding configurable exploration, episode limits, safer training updates,
and structured training history.
"""
from __future__ import annotations

import datetime
import random
from typing import Any

import numpy as np
import tensorflow as tf
from tensorflow.keras.models import clone_model

from TreasureMaze import TreasureMaze
from GameExperience import GameExperience

# Action constants used by the original notebook.
LEFT, UP, RIGHT, DOWN = 0, 1, 2, 3

# Backward-compatible notebook-level exploration value.
epsilon = 1.0


def format_time(seconds: float) -> str:
    """Return elapsed time in a readable format."""
    if seconds < 400:
        return f"{seconds:.1f} seconds"
    if seconds < 4000:
        return f"{seconds / 60.0:.2f} minutes"
    return f"{seconds / 3600.0:.2f} hours"


def train_step(model, inputs, targets, optimizer=None):
    """
    Apply one gradient update.

    Unlike the original notebook's global-model train_step, this function
    receives the model directly, so the training function can be reused
    without relying on a hidden global variable.
    """
    if optimizer is None:
        optimizer = tf.keras.optimizers.Adam()

    inputs = tf.convert_to_tensor(inputs, dtype=tf.float32)
    targets = tf.convert_to_tensor(targets, dtype=tf.float32)

    with tf.GradientTape() as tape:
        predictions = model(inputs, training=True)
        loss = tf.keras.losses.MeanSquaredError()(targets, predictions)

    gradients = tape.gradient(loss, model.trainable_variables)
    pairs = [(g, v) for g, v in zip(gradients, model.trainable_variables)
             if g is not None]
    if pairs:
        optimizer.apply_gradients(pairs)
    return loss


def _get_action_scores(experience, state):
    """Normalize model predictions to a one-dimensional Q-value array."""
    scores = np.asarray(experience.predict(state), dtype=np.float32)
    return scores.reshape(-1)


def qtrain(model, maze, **opt):
    """
    Train the pirate agent.

    Optional settings:
      n_epoch: maximum training episodes (default 15000)
      max_memory: replay memory capacity (default 1000)
      data_size: replay batch size (default 50)
      target_update_freq: target-network update interval (default 50)
      exploration: 'balanced', 'aggressive', or 'patient'
      epsilon_start / epsilon_min / epsilon_decay: exploration controls
      max_steps_per_episode: episode safety limit
      patience: stop after this many episodes without a new best win rate
      early_stop: enable/disable early stopping (default True)

    'aggressive' reduces random exploration more quickly. 'patient'
    maintains exploration longer. 'balanced' is the default.
    """
    global epsilon

    n_epoch = int(opt.get("n_epoch", 15000))
    max_memory = int(opt.get("max_memory", 1000))
    data_size = int(opt.get("data_size", 50))
    target_update_freq = max(1, int(opt.get("target_update_freq", 50)))
    max_steps = int(opt.get("max_steps_per_episode", maze.size * 4))
    profile = str(opt.get("exploration", "balanced")).lower()

    profiles = {
        "aggressive": (0.70, 0.05, 0.990),
        "balanced":   (1.00, 0.05, 0.995),
        "patient":    (1.00, 0.10, 0.998),
    }
    if profile not in profiles:
        raise ValueError("exploration must be 'aggressive', 'balanced', or 'patient'")

    start_epsilon, default_min, default_decay = profiles[profile]
    epsilon = float(opt.get("epsilon_start", start_epsilon))
    epsilon_min = float(opt.get("epsilon_min", default_min))
    epsilon_decay = float(opt.get("epsilon_decay", default_decay))
    if not (0.0 <= epsilon_min <= epsilon <= 1.0):
        raise ValueError("Require 0 <= epsilon_min <= epsilon_start <= 1")
    if not (0.0 < epsilon_decay <= 1.0):
        raise ValueError("epsilon_decay must be greater than 0 and at most 1")

    start_time = datetime.datetime.now()
    qmaze = TreasureMaze(maze)

    # Keep a separate target network, as in the original project.
    with tf.device("/CPU:0"):
        target_model = clone_model(model)
        target_model.set_weights(model.get_weights())

    experience = GameExperience(
        model, target_model, max_memory=max_memory
    )
    optimizer = tf.keras.optimizers.Adam()

    win_history = []
    epoch_history = []
    history_window = max(1, qmaze.maze.size // 2)
    best_win_rate = 0.0
    episodes_without_improvement = 0
    patience = int(opt.get("patience", 250))
    early_stop = bool(opt.get("early_stop", True))

    for epoch in range(n_epoch):
        agent_cell = random.choice(qmaze.free_cells)
        qmaze.reset(agent_cell)
        envstate = qmaze.observe()
        game_status = "not_over"
        losses = []
        steps = 0
        episode_won = False

        while game_status == "not_over" and steps < max_steps:
            previous_state = envstate
            valid_actions = qmaze.valid_actions()

            if not valid_actions:
                # No legal move: end the episode without selecting an invalid action.
                game_status = "lose"
                break

            if np.random.random() < epsilon:
                action = random.choice(valid_actions)
            else:
                scores = _get_action_scores(experience, previous_state)
                action = max(
                    valid_actions,
                    key=lambda a: scores[a] if a < len(scores) else -np.inf
                )

            envstate, reward, game_status = qmaze.act(action)
            steps += 1

            experience.remember([
                previous_state, action, reward, envstate, game_status
            ])

            # Train only when replay memory can supply a batch.
            try:
                inputs, targets = experience.get_data(data_size)
                inputs = np.asarray(inputs, dtype=np.float32)
                targets = np.asarray(targets, dtype=np.float32)
                if inputs.size and targets.size:
                    loss = train_step(model, inputs, targets, optimizer)
                    losses.append(float(loss.numpy()))
            except (ValueError, IndexError):
                # Early episodes may not yet contain enough replay samples.
                pass

        if game_status == "not_over":
            # The episode hit its safety limit.
            game_status = "lose"

        episode_won = (game_status == "win")
        win_history.append(1 if episode_won else 0)

        if (epoch + 1) % target_update_freq == 0:
            target_model.set_weights(model.get_weights())

        recent = win_history[-history_window:]
        win_rate = float(np.mean(recent)) if recent else 0.0
        mean_loss = float(np.mean(losses)) if losses else 0.0

        if win_rate > best_win_rate:
            best_win_rate = win_rate
            episodes_without_improvement = 0
        else:
            episodes_without_improvement += 1

        # Gradually reduce random exploration, but never go below the floor.
        epsilon = max(epsilon * epsilon_decay, epsilon_min)

        record = {
            "epoch": epoch + 1,
            "loss": mean_loss,
            "win": int(episode_won),
            "win_rate": win_rate,
            "epsilon": epsilon,
            "steps": steps,
        }
        epoch_history.append(record)

        elapsed = (datetime.datetime.now() - start_time).total_seconds()
        print(
            f"Episode: {epoch + 1:04d}/{n_epoch} | "
            f"Loss: {mean_loss:.4f} | Win rate: {win_rate:.3f} | "
            f"Epsilon: {epsilon:.3f} | Steps: {steps} | "
            f"Time: {format_time(elapsed)}"
        )

        # A high recent win rate is not enough: verify every valid start cell.
        if win_rate >= 0.999 and completion_check(model, maze):
            print(f"All starting positions completed at episode {epoch + 1}.")
            break

        if early_stop and patience > 0 and episodes_without_improvement >= patience:
            print(f"Stopping after {patience} episodes without a new best win rate.")
            break

    print(
        "Training complete in:",
        format_time((datetime.datetime.now() - start_time).total_seconds())
    )
    return epoch_history


def play_game(model, qmaze, pirate_cell, max_steps=None):
    """Run a greedy evaluation game from one starting cell."""
    qmaze.reset(pirate_cell)
    envstate = qmaze.observe()
    limit = max_steps if max_steps is not None else qmaze.maze.size * 4

    for _ in range(limit):
        state = np.asarray(envstate, dtype=np.float32).reshape(1, -1)
        q_values = model(state, training=False).numpy().reshape(-1)
        valid_actions = qmaze.valid_actions()
        if not valid_actions:
            return False
        action = max(
            valid_actions,
            key=lambda a: q_values[a] if a < len(q_values) else -np.inf
        )
        envstate, _, status = qmaze.act(action)
        if status == "win":
            return True
        if status == "lose":
            return False
    return False


def completion_check(model, maze_or_qmaze, max_steps=None):
    """
    Confirm that the trained agent wins from every valid starting cell.
    This preserves the stronger validation used in the original notebook.
    """
    qmaze = (
        maze_or_qmaze
        if isinstance(maze_or_qmaze, TreasureMaze)
        else TreasureMaze(maze_or_qmaze)
    )
    for cell in qmaze.free_cells:
        if not qmaze.valid_actions(cell):
            continue
        if not play_game(model, qmaze, cell, max_steps=max_steps):
            return False
    return True
