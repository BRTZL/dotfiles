# Tool initializations

# mise: Node, Ruby and their global CLIs (config: ~/.config/mise/config.toml)
eval "$(/opt/homebrew/bin/mise activate zsh)"

# Bun completions
[ -s "$HOME/.bun/_bun" ] && source "$HOME/.bun/_bun"

# EAS autocomplete
EAS_AC_ZSH_SETUP_PATH="$HOME/Library/Caches/eas-cli/autocomplete/zsh_setup" && test -f $EAS_AC_ZSH_SETUP_PATH && source $EAS_AC_ZSH_SETUP_PATH
