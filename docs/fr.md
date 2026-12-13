# Warmup

Thermostats de plancher chauffant Warmup 4IE : température, consigne, mode, programme

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le magasin des intégrations externes.
2. Cherchez **Warmup** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l’intégration apparaît dans la liste.

## Configuration

Ouvrez l’onglet **Configuration** et saisissez l’e-mail et le mot de passe de votre compte [My Warmup](https://my.warmup.com/login), puis enregistrez. **Tester la connexion** vérifie les identifiants. Les thermostats passent par le cloud Warmup (il n’y a pas d’API locale) : une connexion internet est nécessaire. L’intervalle de rafraîchissement est de 5 minutes par défaut (1 minute minimum).

## Utilisation

Dans l’onglet **Découverte**, ajoutez vos thermostats. Chacun fournit :

- une **température de consigne** modifiable (elle maintient une température fixe) ;
- la **température** de la pièce, celle du **sol** et celle de l’**air** ;
- un interrupteur **mode programme** : activé, il suit le programme hebdomadaire ; désactivé, il maintient une température fixe.

Le programme hebdomadaire se modifie dans l’application My Warmup.

## Scènes et tableaux de bord

**Déclencheur** — _Mode du thermostat changé_ : se déclenche quand un thermostat change de mode (programme, dérogation, hors-gel, éteint...). Filtrage par thermostat ou nouveau mode ; variables : `mode`, `previous_mode`, `target_temperature`, `temperature`.

**Actions** — _Fixer une température_, _Déroger pour un temps_ (dérogation temporaire, puis retour au mode précédent), _Suivre le programme_, _Hors-gel ou arrêt_ (s’applique à tous les thermostats du même lieu).

**Widget** — _Thermostats_ : température et mode de chaque thermostat, avec un bouton de rafraîchissement.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-warmup/issues). Cette intégration n’est pas affiliée à Warmup.
