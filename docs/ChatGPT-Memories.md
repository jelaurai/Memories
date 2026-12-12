# Memories 1.2 · Référence à joindre à ChatGPT

Applique ces instructions aux notes que je fournirai. Ne recopie pas les exemples. Utilise la véritable date d’apprentissage à la place de AAAA-MM-JJ. Si je joins seulement ce document, attends mes notes.

Transforme mes notes en publications Memories en français. Une idée par carte. Ne fabrique ni faits, ni chiffres, ni sources. Rends uniquement un objet JSON valide de cette forme :
{"version":1,"cards":[{"type":"text","title":"Titre","category":"Catégorie","tags":["Mot clé"],"learning_date":"AAAA-MM-JJ","content":"Texte en Markdown simple","importance":3}]}
Au moins une carte. Obligatoires : type, title, category, tags (liste éventuellement vide de textes), learning_date (AAAA-MM-JJ, date d’apprentissage donnée ou date du jour) et content (texte, même pour un visuel). Facultatifs : importance (entier 1 à 5, défaut 3), question et answer (toujours ensemble), source, author, url HTTP ou HTTPS, reference. Omettre les champs inconnus ou vides. Aucun identifiant, aucune clé supplémentaire.
Types simples : text, quote, reflection. Pour qa et quiz, question et answer obligatoires. Pour quiz uniquement, ajoute choices (au moins deux textes distincts dont un égal exactement à answer). Pour table, ajoute table, au moins deux lignes non vides de même longueur (tableaux de textes, en-têtes inclus). Pour timeline libre, ajoute timeline, liste non vide de paires [date en texte,événement en texte]. Le champ image est facultatif pour tout type et obligatoire pour le type image : uniquement une véritable image locale JPEG, PNG, GIF ou WebP encodée en URL de données base64. Ne génère pas de base64. Sans image fournie, préfère une carte textuelle à illustrer manuellement, sauf pour un brouillon map.

Ne crée, ne complète et n’estime aucune donnée numérique. Si les chiffres nécessaires manquent, utilise une carte textuelle.
Pour type chart, ajoute chart sous forme de liste non vide de paires [libellé,nombre positif ou nul] pour les barres classiques ou d’objet {version:1,kind,labels,series}. labels : 1 à 100 textes distincts. series : 1 à 8 objets {name,values}, noms distincts, values : tableau contenant un nombre signé par libellé (valeur absolue ≤ 10^15). kind : horizontal, bar, line, area, stacked (au moins deux séries), pie ou donut (une série, 1 à 8 parts non négatives de total positif), radar (3 à 12 axes) ou scatter (omettre labels et utiliser 1 à 500 couples [x,y] numériques par série). Facultatif : title, unit, legend et tooltips (deux booléens), xLabel et yLabel (sauf pie, donut, radar), yRange [min,max] croissant pour les valeurs sauf pie et donut, xRange pour scatter uniquement.
Pour type diagram, ajoute diagram : {version:1,kind,nodes,edges}, title facultatif. kind : flow, hierarchy, concept, process, cause, family, dynasty ou institutions. 2 à 30 nodes {id,label}, id unique de 1 à 32 caractères ASCII commençant par une lettre, puis lettres, chiffres, - ou _. 1 à 60 edges {from,to,label} entre identifiants distincts, label facultatif. Relie tous les éléments sans répéter de lien et sans lien d’un élément vers lui-même. Hiérarchie : une racine, un parent par autre nœud. Textes des graphiques avancés et diagrammes : 1 à 100 caractères. Aucun code, HTML ou SVG. Utilise des clés entre guillemets doubles dans tout le JSON.

Histoire : learning_date désigne uniquement le jour où je l’ai appris. Pour toute période historique, emploie period={"start":{"year":44,"era":"BC"}} avec end facultatif de même forme. Année entière de 1 à 999999, jamais zéro, BC avant J.-C., AD après. Pour chaque date, precision facultative : exact, circa (vers), uncertain (incertain) ou circa_uncertain. N’invente aucune date, ne présente pas une tradition comme un fait établi. Si la date manque, garde une carte textuelle.
Pour type history ajoute un objet history contenant version:1, kind et éventuellement title. Selon kind ajoute uniquement :
- timeline ou biography : events, liste de 1 à 100 objets {period,label,detail facultatif}.
- parallel : tracks, liste de 2 à 8 objets {name,events} aux noms distincts, mêmes règles pour events.
- comparison : subjects, liste de 2 à 8 objets {name,period facultatif} aux noms distincts, et rows, 1 à 30 objets {aspect,values}, values contient un texte par sujet dans le même ordre.
- map : period et caption. Donne la source réelle de la carte dans source au niveau de la carte Memories. Laisse-moi joindre l’image locale dans l’aperçu. Sans source connue, demande-la avant de produire le JSON.
Pour type diagram utilise aussi les kinds family (parent vers enfant, deux parents possibles), dynasty (filiation ou succession, préciser les liens), institutions (pouvoirs et fonctions) et cause (enchaînement historique). Les diagrammes et chaque élément de nodes acceptent period facultatif. Pas de cycles familiaux ou dynastiques. Ne confonds pas les règnes et les vies. Utilise uniquement des informations fournies.
Les 24 exemples de la galerie regroupent les 9 graphiques avancés, les barres classiques V1, les 5 diagrammes généraux, les 5 formats history et les 4 diagrammes historiques (dont cause avec une période). Choisis le format pertinent. Un seul champ de données spécifique par carte, du même nom que le type, sauf choices pour quiz.

## Schéma JSON complet des publications enregistrables

Ce schéma concerne les imports. Les sauvegardes contiennent en plus les identifiants et les historiques et se restaurent dans Paramètres. Les contraintes de correspondance entre éléments, de tri des bornes, de graphe et de décodage des images sont vérifiées dans Memories en complément du schéma. Les chaînes sont nettoyées de leurs espaces extérieurs. Respecte toutes les règles ci-dessus.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "properties": {
    "version": {
      "type": "number",
      "const": 1
    },
    "cards": {
      "minItems": 1,
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "type": {
            "type": "string",
            "enum": [
              "text",
              "quote",
              "qa",
              "reflection",
              "image",
              "quiz",
              "chart",
              "diagram",
              "table",
              "timeline",
              "history"
            ]
          },
          "title": {
            "type": "string",
            "minLength": 1
          },
          "category": {
            "type": "string",
            "minLength": 1
          },
          "tags": {
            "type": "array",
            "items": {
              "type": "string",
              "minLength": 1
            }
          },
          "learning_date": {
            "type": "string",
            "format": "date",
            "pattern": "^(?:(?:\\d\\d[2468][048]|\\d\\d[13579][26]|\\d\\d0[48]|[02468][048]00|[13579][26]00)-02-29|\\d{4}-(?:(?:0[13578]|1[02])-(?:0[1-9]|[12]\\d|3[01])|(?:0[469]|11)-(?:0[1-9]|[12]\\d|30)|(?:02)-(?:0[1-9]|1\\d|2[0-8])))$"
          },
          "content": {
            "type": "string",
            "minLength": 1
          },
          "question": {
            "type": "string",
            "minLength": 1
          },
          "answer": {
            "type": "string",
            "minLength": 1
          },
          "importance": {
            "default": 3,
            "type": "integer",
            "minimum": 1,
            "maximum": 5
          },
          "source": {
            "type": "string",
            "minLength": 1
          },
          "author": {
            "type": "string",
            "minLength": 1
          },
          "url": {
            "type": "string",
            "format": "uri",
            "pattern": "^[Hh][Tt][Tt][Pp][Ss]?:"
          },
          "reference": {
            "type": "string",
            "minLength": 1
          },
          "image": {
            "type": "string",
            "pattern": "^data:image\\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$"
          },
          "choices": {
            "minItems": 2,
            "type": "array",
            "items": {
              "type": "string",
              "minLength": 1
            },
            "uniqueItems": true
          },
          "history": {
            "oneOf": [
              {
                "type": "object",
                "properties": {
                  "version": {
                    "type": "number",
                    "const": 1
                  },
                  "title": {
                    "type": "string",
                    "minLength": 1
                  },
                  "kind": {
                    "type": "string",
                    "enum": [
                      "timeline",
                      "biography"
                    ]
                  },
                  "events": {
                    "minItems": 1,
                    "maxItems": 100,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "period": {
                          "type": "object",
                          "properties": {
                            "start": {
                              "type": "object",
                              "properties": {
                                "year": {
                                  "type": "integer",
                                  "minimum": 1,
                                  "maximum": 999999
                                },
                                "era": {
                                  "type": "string",
                                  "enum": [
                                    "BC",
                                    "AD"
                                  ]
                                },
                                "precision": {
                                  "type": "string",
                                  "enum": [
                                    "exact",
                                    "circa",
                                    "uncertain",
                                    "circa_uncertain"
                                  ]
                                }
                              },
                              "required": [
                                "year",
                                "era"
                              ],
                              "additionalProperties": false
                            },
                            "end": {
                              "type": "object",
                              "properties": {
                                "year": {
                                  "type": "integer",
                                  "minimum": 1,
                                  "maximum": 999999
                                },
                                "era": {
                                  "type": "string",
                                  "enum": [
                                    "BC",
                                    "AD"
                                  ]
                                },
                                "precision": {
                                  "type": "string",
                                  "enum": [
                                    "exact",
                                    "circa",
                                    "uncertain",
                                    "circa_uncertain"
                                  ]
                                }
                              },
                              "required": [
                                "year",
                                "era"
                              ],
                              "additionalProperties": false
                            }
                          },
                          "required": [
                            "start"
                          ],
                          "additionalProperties": false
                        },
                        "label": {
                          "type": "string",
                          "minLength": 1
                        },
                        "detail": {
                          "type": "string",
                          "minLength": 1
                        }
                      },
                      "required": [
                        "period",
                        "label"
                      ],
                      "additionalProperties": false
                    }
                  }
                },
                "required": [
                  "version",
                  "kind",
                  "events"
                ],
                "additionalProperties": false
              },
              {
                "type": "object",
                "properties": {
                  "version": {
                    "type": "number",
                    "const": 1
                  },
                  "title": {
                    "type": "string",
                    "minLength": 1
                  },
                  "kind": {
                    "type": "string",
                    "const": "parallel"
                  },
                  "tracks": {
                    "minItems": 2,
                    "maxItems": 8,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "name": {
                          "type": "string",
                          "minLength": 1
                        },
                        "events": {
                          "minItems": 1,
                          "maxItems": 100,
                          "type": "array",
                          "items": {
                            "type": "object",
                            "properties": {
                              "period": {
                                "type": "object",
                                "properties": {
                                  "start": {
                                    "type": "object",
                                    "properties": {
                                      "year": {
                                        "type": "integer",
                                        "minimum": 1,
                                        "maximum": 999999
                                      },
                                      "era": {
                                        "type": "string",
                                        "enum": [
                                          "BC",
                                          "AD"
                                        ]
                                      },
                                      "precision": {
                                        "type": "string",
                                        "enum": [
                                          "exact",
                                          "circa",
                                          "uncertain",
                                          "circa_uncertain"
                                        ]
                                      }
                                    },
                                    "required": [
                                      "year",
                                      "era"
                                    ],
                                    "additionalProperties": false
                                  },
                                  "end": {
                                    "type": "object",
                                    "properties": {
                                      "year": {
                                        "type": "integer",
                                        "minimum": 1,
                                        "maximum": 999999
                                      },
                                      "era": {
                                        "type": "string",
                                        "enum": [
                                          "BC",
                                          "AD"
                                        ]
                                      },
                                      "precision": {
                                        "type": "string",
                                        "enum": [
                                          "exact",
                                          "circa",
                                          "uncertain",
                                          "circa_uncertain"
                                        ]
                                      }
                                    },
                                    "required": [
                                      "year",
                                      "era"
                                    ],
                                    "additionalProperties": false
                                  }
                                },
                                "required": [
                                  "start"
                                ],
                                "additionalProperties": false
                              },
                              "label": {
                                "type": "string",
                                "minLength": 1
                              },
                              "detail": {
                                "type": "string",
                                "minLength": 1
                              }
                            },
                            "required": [
                              "period",
                              "label"
                            ],
                            "additionalProperties": false
                          }
                        }
                      },
                      "required": [
                        "name",
                        "events"
                      ],
                      "additionalProperties": false
                    }
                  }
                },
                "required": [
                  "version",
                  "kind",
                  "tracks"
                ],
                "additionalProperties": false
              },
              {
                "type": "object",
                "properties": {
                  "version": {
                    "type": "number",
                    "const": 1
                  },
                  "title": {
                    "type": "string",
                    "minLength": 1
                  },
                  "kind": {
                    "type": "string",
                    "const": "comparison"
                  },
                  "subjects": {
                    "minItems": 2,
                    "maxItems": 8,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "name": {
                          "type": "string",
                          "minLength": 1
                        },
                        "period": {
                          "type": "object",
                          "properties": {
                            "start": {
                              "type": "object",
                              "properties": {
                                "year": {
                                  "type": "integer",
                                  "minimum": 1,
                                  "maximum": 999999
                                },
                                "era": {
                                  "type": "string",
                                  "enum": [
                                    "BC",
                                    "AD"
                                  ]
                                },
                                "precision": {
                                  "type": "string",
                                  "enum": [
                                    "exact",
                                    "circa",
                                    "uncertain",
                                    "circa_uncertain"
                                  ]
                                }
                              },
                              "required": [
                                "year",
                                "era"
                              ],
                              "additionalProperties": false
                            },
                            "end": {
                              "type": "object",
                              "properties": {
                                "year": {
                                  "type": "integer",
                                  "minimum": 1,
                                  "maximum": 999999
                                },
                                "era": {
                                  "type": "string",
                                  "enum": [
                                    "BC",
                                    "AD"
                                  ]
                                },
                                "precision": {
                                  "type": "string",
                                  "enum": [
                                    "exact",
                                    "circa",
                                    "uncertain",
                                    "circa_uncertain"
                                  ]
                                }
                              },
                              "required": [
                                "year",
                                "era"
                              ],
                              "additionalProperties": false
                            }
                          },
                          "required": [
                            "start"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "required": [
                        "name"
                      ],
                      "additionalProperties": false
                    }
                  },
                  "rows": {
                    "minItems": 1,
                    "maxItems": 30,
                    "type": "array",
                    "items": {
                      "type": "object",
                      "properties": {
                        "aspect": {
                          "type": "string",
                          "minLength": 1
                        },
                        "values": {
                          "minItems": 2,
                          "maxItems": 8,
                          "type": "array",
                          "items": {
                            "type": "string",
                            "minLength": 1
                          }
                        }
                      },
                      "required": [
                        "aspect",
                        "values"
                      ],
                      "additionalProperties": false
                    }
                  }
                },
                "required": [
                  "version",
                  "kind",
                  "subjects",
                  "rows"
                ],
                "additionalProperties": false
              },
              {
                "type": "object",
                "properties": {
                  "version": {
                    "type": "number",
                    "const": 1
                  },
                  "title": {
                    "type": "string",
                    "minLength": 1
                  },
                  "kind": {
                    "type": "string",
                    "const": "map"
                  },
                  "period": {
                    "type": "object",
                    "properties": {
                      "start": {
                        "type": "object",
                        "properties": {
                          "year": {
                            "type": "integer",
                            "minimum": 1,
                            "maximum": 999999
                          },
                          "era": {
                            "type": "string",
                            "enum": [
                              "BC",
                              "AD"
                            ]
                          },
                          "precision": {
                            "type": "string",
                            "enum": [
                              "exact",
                              "circa",
                              "uncertain",
                              "circa_uncertain"
                            ]
                          }
                        },
                        "required": [
                          "year",
                          "era"
                        ],
                        "additionalProperties": false
                      },
                      "end": {
                        "type": "object",
                        "properties": {
                          "year": {
                            "type": "integer",
                            "minimum": 1,
                            "maximum": 999999
                          },
                          "era": {
                            "type": "string",
                            "enum": [
                              "BC",
                              "AD"
                            ]
                          },
                          "precision": {
                            "type": "string",
                            "enum": [
                              "exact",
                              "circa",
                              "uncertain",
                              "circa_uncertain"
                            ]
                          }
                        },
                        "required": [
                          "year",
                          "era"
                        ],
                        "additionalProperties": false
                      }
                    },
                    "required": [
                      "start"
                    ],
                    "additionalProperties": false
                  },
                  "caption": {
                    "type": "string",
                    "minLength": 1
                  }
                },
                "required": [
                  "version",
                  "kind",
                  "period",
                  "caption"
                ],
                "additionalProperties": false
              }
            ]
          },
          "diagram": {
            "type": "object",
            "properties": {
              "version": {
                "type": "number",
                "const": 1
              },
              "kind": {
                "type": "string",
                "enum": [
                  "flow",
                  "hierarchy",
                  "concept",
                  "process",
                  "cause",
                  "family",
                  "dynasty",
                  "institutions"
                ]
              },
              "title": {
                "type": "string",
                "minLength": 1,
                "maxLength": 100
              },
              "period": {
                "type": "object",
                "properties": {
                  "start": {
                    "type": "object",
                    "properties": {
                      "year": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 999999
                      },
                      "era": {
                        "type": "string",
                        "enum": [
                          "BC",
                          "AD"
                        ]
                      },
                      "precision": {
                        "type": "string",
                        "enum": [
                          "exact",
                          "circa",
                          "uncertain",
                          "circa_uncertain"
                        ]
                      }
                    },
                    "required": [
                      "year",
                      "era"
                    ],
                    "additionalProperties": false
                  },
                  "end": {
                    "type": "object",
                    "properties": {
                      "year": {
                        "type": "integer",
                        "minimum": 1,
                        "maximum": 999999
                      },
                      "era": {
                        "type": "string",
                        "enum": [
                          "BC",
                          "AD"
                        ]
                      },
                      "precision": {
                        "type": "string",
                        "enum": [
                          "exact",
                          "circa",
                          "uncertain",
                          "circa_uncertain"
                        ]
                      }
                    },
                    "required": [
                      "year",
                      "era"
                    ],
                    "additionalProperties": false
                  }
                },
                "required": [
                  "start"
                ],
                "additionalProperties": false
              },
              "nodes": {
                "minItems": 2,
                "maxItems": 30,
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "id": {
                      "type": "string",
                      "pattern": "^[a-zA-Z][a-zA-Z0-9_-]{0,31}$"
                    },
                    "label": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 100
                    },
                    "period": {
                      "type": "object",
                      "properties": {
                        "start": {
                          "type": "object",
                          "properties": {
                            "year": {
                              "type": "integer",
                              "minimum": 1,
                              "maximum": 999999
                            },
                            "era": {
                              "type": "string",
                              "enum": [
                                "BC",
                                "AD"
                              ]
                            },
                            "precision": {
                              "type": "string",
                              "enum": [
                                "exact",
                                "circa",
                                "uncertain",
                                "circa_uncertain"
                              ]
                            }
                          },
                          "required": [
                            "year",
                            "era"
                          ],
                          "additionalProperties": false
                        },
                        "end": {
                          "type": "object",
                          "properties": {
                            "year": {
                              "type": "integer",
                              "minimum": 1,
                              "maximum": 999999
                            },
                            "era": {
                              "type": "string",
                              "enum": [
                                "BC",
                                "AD"
                              ]
                            },
                            "precision": {
                              "type": "string",
                              "enum": [
                                "exact",
                                "circa",
                                "uncertain",
                                "circa_uncertain"
                              ]
                            }
                          },
                          "required": [
                            "year",
                            "era"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "required": [
                        "start"
                      ],
                      "additionalProperties": false
                    }
                  },
                  "required": [
                    "id",
                    "label"
                  ],
                  "additionalProperties": false
                }
              },
              "edges": {
                "minItems": 1,
                "maxItems": 60,
                "type": "array",
                "items": {
                  "type": "object",
                  "properties": {
                    "from": {
                      "type": "string",
                      "pattern": "^[a-zA-Z][a-zA-Z0-9_-]{0,31}$"
                    },
                    "to": {
                      "type": "string",
                      "pattern": "^[a-zA-Z][a-zA-Z0-9_-]{0,31}$"
                    },
                    "label": {
                      "type": "string",
                      "minLength": 1,
                      "maxLength": 100
                    }
                  },
                  "required": [
                    "from",
                    "to"
                  ],
                  "additionalProperties": false
                }
              }
            },
            "required": [
              "version",
              "kind",
              "nodes",
              "edges"
            ],
            "additionalProperties": false
          },
          "chart": {
            "anyOf": [
              {
                "oneOf": [
                  {
                    "type": "object",
                    "properties": {
                      "version": {
                        "type": "number",
                        "const": 1
                      },
                      "title": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "unit": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "legend": {
                        "type": "boolean"
                      },
                      "tooltips": {
                        "type": "boolean"
                      },
                      "labels": {
                        "minItems": 1,
                        "maxItems": 100,
                        "type": "array",
                        "items": {
                          "type": "string",
                          "minLength": 1,
                          "maxLength": 100
                        },
                        "uniqueItems": true
                      },
                      "series": {
                        "minItems": 1,
                        "maxItems": 8,
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "name": {
                              "type": "string",
                              "minLength": 1,
                              "maxLength": 100
                            },
                            "values": {
                              "minItems": 1,
                              "maxItems": 100,
                              "type": "array",
                              "items": {
                                "type": "number",
                                "minimum": -1000000000000000,
                                "maximum": 1000000000000000
                              }
                            }
                          },
                          "required": [
                            "name",
                            "values"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "xLabel": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "yLabel": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "yRange": {
                        "type": "array",
                        "prefixItems": [
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          },
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          }
                        ],
                        "items": false,
                        "minItems": 2,
                        "maxItems": 2
                      },
                      "kind": {
                        "type": "string",
                        "enum": [
                          "horizontal",
                          "bar",
                          "line",
                          "area",
                          "stacked"
                        ]
                      }
                    },
                    "required": [
                      "version",
                      "labels",
                      "series",
                      "kind"
                    ],
                    "additionalProperties": false,
                    "allOf": [
                      {
                        "if": {
                          "properties": {
                            "kind": {
                              "const": "stacked"
                            }
                          }
                        },
                        "then": {
                          "properties": {
                            "series": {
                              "minItems": 2
                            }
                          }
                        }
                      }
                    ]
                  },
                  {
                    "type": "object",
                    "properties": {
                      "version": {
                        "type": "number",
                        "const": 1
                      },
                      "title": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "unit": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "legend": {
                        "type": "boolean"
                      },
                      "tooltips": {
                        "type": "boolean"
                      },
                      "labels": {
                        "minItems": 1,
                        "maxItems": 8,
                        "type": "array",
                        "items": {
                          "type": "string",
                          "minLength": 1,
                          "maxLength": 100
                        },
                        "uniqueItems": true
                      },
                      "series": {
                        "minItems": 1,
                        "maxItems": 1,
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "name": {
                              "type": "string",
                              "minLength": 1,
                              "maxLength": 100
                            },
                            "values": {
                              "minItems": 1,
                              "maxItems": 100,
                              "type": "array",
                              "items": {
                                "type": "number",
                                "minimum": 0,
                                "maximum": 1000000000000000
                              },
                              "contains": {
                                "exclusiveMinimum": 0
                              }
                            }
                          },
                          "required": [
                            "name",
                            "values"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "kind": {
                        "type": "string",
                        "enum": [
                          "pie",
                          "donut"
                        ]
                      }
                    },
                    "required": [
                      "version",
                      "labels",
                      "series",
                      "kind"
                    ],
                    "additionalProperties": false
                  },
                  {
                    "type": "object",
                    "properties": {
                      "version": {
                        "type": "number",
                        "const": 1
                      },
                      "title": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "unit": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "legend": {
                        "type": "boolean"
                      },
                      "tooltips": {
                        "type": "boolean"
                      },
                      "labels": {
                        "minItems": 3,
                        "maxItems": 12,
                        "type": "array",
                        "items": {
                          "type": "string",
                          "minLength": 1,
                          "maxLength": 100
                        },
                        "uniqueItems": true
                      },
                      "series": {
                        "minItems": 1,
                        "maxItems": 8,
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "name": {
                              "type": "string",
                              "minLength": 1,
                              "maxLength": 100
                            },
                            "values": {
                              "minItems": 1,
                              "maxItems": 100,
                              "type": "array",
                              "items": {
                                "type": "number",
                                "minimum": -1000000000000000,
                                "maximum": 1000000000000000
                              }
                            }
                          },
                          "required": [
                            "name",
                            "values"
                          ],
                          "additionalProperties": false
                        }
                      },
                      "kind": {
                        "type": "string",
                        "const": "radar"
                      },
                      "yRange": {
                        "type": "array",
                        "prefixItems": [
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          },
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          }
                        ],
                        "items": false,
                        "minItems": 2,
                        "maxItems": 2
                      }
                    },
                    "required": [
                      "version",
                      "labels",
                      "series",
                      "kind"
                    ],
                    "additionalProperties": false
                  },
                  {
                    "type": "object",
                    "properties": {
                      "version": {
                        "type": "number",
                        "const": 1
                      },
                      "title": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "unit": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "legend": {
                        "type": "boolean"
                      },
                      "tooltips": {
                        "type": "boolean"
                      },
                      "xLabel": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "yLabel": {
                        "type": "string",
                        "minLength": 1,
                        "maxLength": 100
                      },
                      "yRange": {
                        "type": "array",
                        "prefixItems": [
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          },
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          }
                        ],
                        "items": false,
                        "minItems": 2,
                        "maxItems": 2
                      },
                      "kind": {
                        "type": "string",
                        "const": "scatter"
                      },
                      "xRange": {
                        "type": "array",
                        "prefixItems": [
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          },
                          {
                            "type": "number",
                            "minimum": -1000000000000000,
                            "maximum": 1000000000000000
                          }
                        ],
                        "items": false,
                        "minItems": 2,
                        "maxItems": 2
                      },
                      "series": {
                        "minItems": 1,
                        "maxItems": 8,
                        "type": "array",
                        "items": {
                          "type": "object",
                          "properties": {
                            "name": {
                              "type": "string",
                              "minLength": 1,
                              "maxLength": 100
                            },
                            "values": {
                              "minItems": 1,
                              "maxItems": 500,
                              "type": "array",
                              "items": {
                                "type": "array",
                                "prefixItems": [
                                  {
                                    "type": "number",
                                    "minimum": -1000000000000000,
                                    "maximum": 1000000000000000
                                  },
                                  {
                                    "type": "number",
                                    "minimum": -1000000000000000,
                                    "maximum": 1000000000000000
                                  }
                                ],
                                "items": false,
                                "minItems": 2,
                                "maxItems": 2
                              }
                            }
                          },
                          "required": [
                            "name",
                            "values"
                          ],
                          "additionalProperties": false
                        }
                      }
                    },
                    "required": [
                      "version",
                      "kind",
                      "series"
                    ],
                    "additionalProperties": false
                  }
                ]
              },
              {
                "minItems": 1,
                "type": "array",
                "items": {
                  "type": "array",
                  "prefixItems": [
                    {
                      "type": "string",
                      "minLength": 1
                    },
                    {
                      "type": "number",
                      "minimum": 0
                    }
                  ],
                  "items": false,
                  "minItems": 2,
                  "maxItems": 2
                }
              }
            ]
          },
          "table": {
            "minItems": 2,
            "type": "array",
            "items": {
              "minItems": 1,
              "type": "array",
              "items": {
                "type": "string",
                "minLength": 1
              }
            }
          },
          "timeline": {
            "minItems": 1,
            "type": "array",
            "items": {
              "type": "array",
              "prefixItems": [
                {
                  "type": "string",
                  "minLength": 1
                },
                {
                  "type": "string",
                  "minLength": 1
                }
              ],
              "items": false,
              "minItems": 2,
              "maxItems": 2
            }
          }
        },
        "required": [
          "type",
          "title",
          "category",
          "tags",
          "learning_date",
          "content"
        ],
        "additionalProperties": false,
        "dependentRequired": {
          "question": [
            "answer"
          ],
          "answer": [
            "question"
          ]
        },
        "allOf": [
          {
            "if": {
              "properties": {
                "type": {
                  "const": "quiz"
                }
              }
            },
            "then": {
              "required": [
                "choices"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "choices"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "history"
                }
              }
            },
            "then": {
              "required": [
                "history"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "history"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "chart"
                }
              }
            },
            "then": {
              "required": [
                "chart"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "chart"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "table"
                }
              }
            },
            "then": {
              "required": [
                "table"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "table"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "diagram"
                }
              }
            },
            "then": {
              "required": [
                "diagram"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "diagram"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "timeline"
                }
              }
            },
            "then": {
              "required": [
                "timeline"
              ]
            },
            "else": {
              "not": {
                "required": [
                  "timeline"
                ]
              }
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "enum": [
                    "qa",
                    "quiz"
                  ]
                }
              }
            },
            "then": {
              "required": [
                "question",
                "answer"
              ]
            }
          },
          {
            "if": {
              "properties": {
                "type": {
                  "const": "image"
                }
              }
            },
            "then": {
              "required": [
                "image"
              ]
            }
          },
          {
            "if": {
              "required": [
                "history"
              ],
              "properties": {
                "history": {
                  "properties": {
                    "kind": {
                      "const": "map"
                    }
                  }
                }
              }
            },
            "then": {
              "required": [
                "image",
                "source"
              ]
            }
          }
        ]
      }
    }
  },
  "required": [
    "version",
    "cards"
  ],
  "additionalProperties": false,
  "title": "Memories 1.2 · Import de publications V1",
  "description": "Les règles sémantiques supplémentaires sont contrôlées par Memories. Transforme mes notes en publications Memories en français. Une idée par carte. Ne fabrique ni faits, ni chiffres, ni sources. Rends uniquement un objet JSON valide de cette forme :\n{\"version\":1,\"cards\":[{\"type\":\"text\",\"title\":\"Titre\",\"category\":\"Catégorie\",\"tags\":[\"Mot clé\"],\"learning_date\":\"AAAA-MM-JJ\",\"content\":\"Texte en Markdown simple\",\"importance\":3}]}\nAu moins une carte. Obligatoires : type, title, category, tags (liste éventuellement vide de textes), learning_date (AAAA-MM-JJ, date d’apprentissage donnée ou date du jour) et content (texte, même pour un visuel). Facultatifs : importance (entier 1 à 5, défaut 3), question et answer (toujours ensemble), source, author, url HTTP ou HTTPS, reference. Omettre les champs inconnus ou vides. Aucun identifiant, aucune clé supplémentaire.\nTypes simples : text, quote, reflection. Pour qa et quiz, question et answer obligatoires. Pour quiz uniquement, ajoute choices (au moins deux textes distincts dont un égal exactement à answer). Pour table, ajoute table, au moins deux lignes non vides de même longueur (tableaux de textes, en-têtes inclus). Pour timeline libre, ajoute timeline, liste non vide de paires [date en texte,événement en texte]. Le champ image est facultatif pour tout type et obligatoire pour le type image : uniquement une véritable image locale JPEG, PNG, GIF ou WebP encodée en URL de données base64. Ne génère pas de base64. Sans image fournie, préfère une carte textuelle à illustrer manuellement, sauf pour un brouillon map.\n\nNe crée, ne complète et n’estime aucune donnée numérique. Si les chiffres nécessaires manquent, utilise une carte textuelle.\nPour type chart, ajoute chart sous forme de liste non vide de paires [libellé,nombre positif ou nul] pour les barres classiques ou d’objet {version:1,kind,labels,series}. labels : 1 à 100 textes distincts. series : 1 à 8 objets {name,values}, noms distincts, values : tableau contenant un nombre signé par libellé (valeur absolue ≤ 10^15). kind : horizontal, bar, line, area, stacked (au moins deux séries), pie ou donut (une série, 1 à 8 parts non négatives de total positif), radar (3 à 12 axes) ou scatter (omettre labels et utiliser 1 à 500 couples [x,y] numériques par série). Facultatif : title, unit, legend et tooltips (deux booléens), xLabel et yLabel (sauf pie, donut, radar), yRange [min,max] croissant pour les valeurs sauf pie et donut, xRange pour scatter uniquement.\nPour type diagram, ajoute diagram : {version:1,kind,nodes,edges}, title facultatif. kind : flow, hierarchy, concept, process, cause, family, dynasty ou institutions. 2 à 30 nodes {id,label}, id unique de 1 à 32 caractères ASCII commençant par une lettre, puis lettres, chiffres, - ou _. 1 à 60 edges {from,to,label} entre identifiants distincts, label facultatif. Relie tous les éléments sans répéter de lien et sans lien d’un élément vers lui-même. Hiérarchie : une racine, un parent par autre nœud. Textes des graphiques avancés et diagrammes : 1 à 100 caractères. Aucun code, HTML ou SVG. Utilise des clés entre guillemets doubles dans tout le JSON.\n\nHistoire : learning_date désigne uniquement le jour où je l’ai appris. Pour toute période historique, emploie period={\"start\":{\"year\":44,\"era\":\"BC\"}} avec end facultatif de même forme. Année entière de 1 à 999999, jamais zéro, BC avant J.-C., AD après. Pour chaque date, precision facultative : exact, circa (vers), uncertain (incertain) ou circa_uncertain. N’invente aucune date, ne présente pas une tradition comme un fait établi. Si la date manque, garde une carte textuelle.\nPour type history ajoute un objet history contenant version:1, kind et éventuellement title. Selon kind ajoute uniquement :\n- timeline ou biography : events, liste de 1 à 100 objets {period,label,detail facultatif}.\n- parallel : tracks, liste de 2 à 8 objets {name,events} aux noms distincts, mêmes règles pour events.\n- comparison : subjects, liste de 2 à 8 objets {name,period facultatif} aux noms distincts, et rows, 1 à 30 objets {aspect,values}, values contient un texte par sujet dans le même ordre.\n- map : period et caption. Donne la source réelle de la carte dans source au niveau de la carte Memories. Laisse-moi joindre l’image locale dans l’aperçu. Sans source connue, demande-la avant de produire le JSON.\nPour type diagram utilise aussi les kinds family (parent vers enfant, deux parents possibles), dynasty (filiation ou succession, préciser les liens), institutions (pouvoirs et fonctions) et cause (enchaînement historique). Les diagrammes et chaque élément de nodes acceptent period facultatif. Pas de cycles familiaux ou dynastiques. Ne confonds pas les règnes et les vies. Utilise uniquement des informations fournies.\nLes 24 exemples de la galerie regroupent les 9 graphiques avancés, les barres classiques V1, les 5 diagrammes généraux, les 5 formats history et les 4 diagrammes historiques (dont cause avec une période). Choisis le format pertinent. Un seul champ de données spécifique par carte, du même nom que le type, sauf choices pour quiz."
}
```

## Les 24 exemples du logiciel

Les exemples sont regroupés dans un lot pour décrire tous les formats. Pour garder un fichier lisible, le dernier exemple map est un brouillon sans image. Joindre une image locale via Modifier dans l’aperçu avant confirmation. Le schéma strict exige image et source pour une carte map enregistrée.

```json
{
  "version": 1,
  "cards": [
    {
      "type": "chart",
      "title": "Du triangle à l’hexagone",
      "category": "Géométrie",
      "tags": [
        "horizontal"
      ],
      "learning_date": "2026-12-12",
      "content": "Le nom du polygone indique son nombre de côtés.",
      "importance": 3,
      "chart": {
        "version": 1,
        "title": "Nombre de côtés",
        "legend": false,
        "tooltips": true,
        "labels": [
          "Triangle",
          "Carré",
          "Pentagone",
          "Hexagone"
        ],
        "series": [
          {
            "name": "Côtés",
            "values": [
              3,
              4,
              5,
              6
            ]
          }
        ],
        "yRange": [
          0,
          8
        ],
        "kind": "horizontal"
      }
    },
    {
      "type": "chart",
      "title": "Les mois du premier trimestre",
      "category": "Calendrier",
      "tags": [
        "bar"
      ],
      "learning_date": "2026-12-12",
      "content": "Février gagne un jour lors des années bissextiles.",
      "importance": 3,
      "chart": {
        "version": 1,
        "unit": "jours",
        "labels": [
          "Janvier",
          "Février",
          "Mars"
        ],
        "series": [
          {
            "name": "2023",
            "values": [
              31,
              28,
              31
            ]
          },
          {
            "name": "2024",
            "values": [
              31,
              29,
              31
            ]
          }
        ],
        "yRange": [
          0,
          35
        ],
        "kind": "bar"
      }
    },
    {
      "type": "chart",
      "title": "Deux échelles de température",
      "category": "Physique",
      "tags": [
        "line"
      ],
      "learning_date": "2026-12-12",
      "content": "Une variation de 1 °C correspond à 1,8 °F. La conversion utilise F = 1,8 × C + 32.",
      "importance": 3,
      "chart": {
        "version": 1,
        "title": "De Celsius à Fahrenheit",
        "unit": "°F",
        "labels": [
          "−25",
          "−22,5",
          "−20",
          "−17,5",
          "−15",
          "−12,5",
          "−10"
        ],
        "series": [
          {
            "name": "Fahrenheit",
            "values": [
              -13,
              -8.5,
              -4,
              0.5,
              5,
              9.5,
              14
            ]
          }
        ],
        "xLabel": "Celsius · °C",
        "yLabel": "Fahrenheit",
        "yRange": [
          -15,
          15
        ],
        "kind": "line"
      }
    },
    {
      "type": "chart",
      "title": "La surface du carré",
      "category": "Géométrie",
      "tags": [
        "area"
      ],
      "learning_date": "2026-12-12",
      "content": "Doubler la longueur du côté multiplie la surface par quatre.",
      "importance": 3,
      "chart": {
        "version": 1,
        "unit": "cm²",
        "labels": [
          "0",
          "1",
          "2",
          "3",
          "4",
          "5"
        ],
        "series": [
          {
            "name": "Aire",
            "values": [
              0,
              1,
              4,
              9,
              16,
              25
            ]
          }
        ],
        "xLabel": "Côté (cm)",
        "kind": "area"
      }
    },
    {
      "type": "chart",
      "title": "Les angles d’un triangle rectangle",
      "category": "Géométrie",
      "tags": [
        "pie"
      ],
      "learning_date": "2026-12-12",
      "content": "Un triangle de 30°, 60° et 90° contient un angle droit. Les secteurs représentent les parts du total de 180°.",
      "importance": 3,
      "chart": {
        "version": 1,
        "unit": "°",
        "labels": [
          "Angle A",
          "Angle B",
          "Angle droit"
        ],
        "series": [
          {
            "name": "Angle",
            "values": [
              30,
              60,
              90
            ]
          }
        ],
        "kind": "pie"
      }
    },
    {
      "type": "chart",
      "title": "Une année de 365 jours",
      "category": "Calendrier",
      "tags": [
        "donut"
      ],
      "learning_date": "2026-12-12",
      "content": "Répartition des jours par trimestre en 2023.",
      "importance": 3,
      "chart": {
        "version": 1,
        "unit": "j",
        "labels": [
          "T1",
          "T2",
          "T3",
          "T4"
        ],
        "series": [
          {
            "name": "Durée",
            "values": [
              90,
              91,
              92,
              92
            ]
          }
        ],
        "kind": "donut"
      }
    },
    {
      "type": "chart",
      "title": "La droite et la parabole",
      "category": "Mathématiques",
      "tags": [
        "scatter"
      ],
      "learning_date": "2026-12-12",
      "content": "Pour x négatif, le carré reste positif. Les deux fonctions coïncident en 0 et en 1.",
      "importance": 3,
      "chart": {
        "version": 1,
        "xLabel": "x",
        "yLabel": "y",
        "yRange": [
          -3,
          5
        ],
        "kind": "scatter",
        "xRange": [
          -3,
          3
        ],
        "series": [
          {
            "name": "y = x",
            "values": [
              [
                -2,
                -2
              ],
              [
                -1,
                -1
              ],
              [
                0,
                0
              ],
              [
                0.5,
                0.5
              ],
              [
                1,
                1
              ],
              [
                2,
                2
              ]
            ]
          },
          {
            "name": "y = x²",
            "values": [
              [
                -2,
                4
              ],
              [
                -1,
                1
              ],
              [
                0,
                0
              ],
              [
                0.5,
                0.25
              ],
              [
                1,
                1
              ],
              [
                2,
                4
              ]
            ]
          }
        ]
      }
    },
    {
      "type": "chart",
      "title": "Deux solides réguliers",
      "category": "Géométrie",
      "tags": [
        "radar"
      ],
      "learning_date": "2026-12-12",
      "content": "Le cube et l’octaèdre échangent leurs nombres de faces et de sommets.",
      "importance": 3,
      "chart": {
        "version": 1,
        "labels": [
          "Faces",
          "Arêtes",
          "Sommets"
        ],
        "series": [
          {
            "name": "Cube",
            "values": [
              6,
              12,
              8
            ]
          },
          {
            "name": "Octaèdre",
            "values": [
              8,
              12,
              6
            ]
          }
        ],
        "kind": "radar",
        "yRange": [
          0,
          12
        ]
      }
    },
    {
      "type": "chart",
      "title": "La structure des Écritures",
      "category": "Théologie",
      "tags": [
        "stacked"
      ],
      "learning_date": "2026-12-12",
      "content": "Nombre de livres selon le décompte usuel des canons protestant et catholique.",
      "importance": 3,
      "chart": {
        "version": 1,
        "unit": "livres",
        "labels": [
          "Protestant",
          "Catholique"
        ],
        "series": [
          {
            "name": "Ancien Testament",
            "values": [
              39,
              46
            ]
          },
          {
            "name": "Nouveau Testament",
            "values": [
              27,
              27
            ]
          }
        ],
        "yRange": [
          0,
          80
        ],
        "kind": "stacked"
      }
    },
    {
      "type": "diagram",
      "title": "Reconnaître un nombre pair",
      "category": "Mathématiques",
      "tags": [
        "flow"
      ],
      "learning_date": "2026-12-12",
      "content": "Pour un entier, examinez le reste de la division par deux.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "flow",
        "nodes": [
          {
            "id": "n0",
            "label": "Reste nul ?"
          },
          {
            "id": "n1",
            "label": "Entier pair"
          },
          {
            "id": "n2",
            "label": "Entier impair"
          }
        ],
        "edges": [
          {
            "from": "n0",
            "to": "n1",
            "label": "Oui"
          },
          {
            "from": "n0",
            "to": "n2",
            "label": "Non"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "Les branches de la philosophie",
      "category": "Philosophie",
      "tags": [
        "hierarchy"
      ],
      "learning_date": "2026-12-12",
      "content": "Quelques domaines et leurs subdivisions.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "hierarchy",
        "nodes": [
          {
            "id": "n0",
            "label": "Philosophie"
          },
          {
            "id": "n1",
            "label": "Éthique"
          },
          {
            "id": "n2",
            "label": "Logique"
          },
          {
            "id": "n3",
            "label": "Éthique appliquée"
          },
          {
            "id": "n4",
            "label": "Éthique normative"
          }
        ],
        "edges": [
          {
            "from": "n0",
            "to": "n1"
          },
          {
            "from": "n0",
            "to": "n2"
          },
          {
            "from": "n1",
            "to": "n3"
          },
          {
            "from": "n1",
            "to": "n4"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "Le cycle de l’eau",
      "category": "Sciences",
      "tags": [
        "concept"
      ],
      "learning_date": "2026-12-12",
      "content": "Trois réservoirs liés par les transformations et le mouvement de l’eau.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "concept",
        "nodes": [
          {
            "id": "n0",
            "label": "Océan"
          },
          {
            "id": "n1",
            "label": "Atmosphère"
          },
          {
            "id": "n2",
            "label": "Continents"
          }
        ],
        "edges": [
          {
            "from": "n0",
            "to": "n1",
            "label": "Évaporation"
          },
          {
            "from": "n1",
            "to": "n2",
            "label": "Précipitations"
          },
          {
            "from": "n2",
            "to": "n0",
            "label": "Ruissellement"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "Le travail de l’historien",
      "category": "Histoire",
      "tags": [
        "process"
      ],
      "learning_date": "2026-12-12",
      "content": "Une démarche possible pour étudier une source.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "process",
        "nodes": [
          {
            "id": "n0",
            "label": "Identifier la source"
          },
          {
            "id": "n1",
            "label": "Situer le contexte"
          },
          {
            "id": "n2",
            "label": "Croiser les récits"
          },
          {
            "id": "n3",
            "label": "Interpréter"
          }
        ],
        "edges": [
          {
            "from": "n0",
            "to": "n1"
          },
          {
            "from": "n1",
            "to": "n2"
          },
          {
            "from": "n2",
            "to": "n3"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "La demande et les prix",
      "category": "Économie",
      "tags": [
        "cause"
      ],
      "learning_date": "2026-12-12",
      "content": "À offre croissante inchangée, une hausse de la demande tend à augmenter le prix d’équilibre.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "cause",
        "nodes": [
          {
            "id": "n0",
            "label": "Hausse de la demande"
          },
          {
            "id": "n1",
            "label": "Offre inchangée"
          },
          {
            "id": "n2",
            "label": "Pression à la hausse sur le prix"
          }
        ],
        "edges": [
          {
            "from": "n0",
            "to": "n2"
          },
          {
            "from": "n1",
            "to": "n2"
          }
        ]
      }
    },
    {
      "type": "chart",
      "title": "Les unités de temps",
      "category": "Mesures",
      "tags": [
        "legacy"
      ],
      "learning_date": "2026-12-12",
      "content": "Durées exprimées en minutes. Exemple du format historique.",
      "importance": 3,
      "chart": [
        [
          "Quart d’heure",
          15
        ],
        [
          "Demi-heure",
          30
        ],
        [
          "Heure",
          60
        ]
      ]
    },
    {
      "type": "history",
      "title": "Du royaume de Juda à la Judée romaine",
      "category": "Histoire biblique",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Les dates proposées pour la destruction du premier Temple varient entre 587 et 586 av. J.-C.",
      "importance": 3,
      "history": {
        "version": 1,
        "kind": "timeline",
        "events": [
          {
            "period": {
              "start": {
                "year": 587,
                "era": "BC",
                "precision": "uncertain"
              }
            },
            "label": "Prise de Jérusalem par les Babyloniens",
            "detail": "Destruction du premier Temple."
          },
          {
            "period": {
              "start": {
                "year": 539,
                "era": "BC"
              }
            },
            "label": "Prise de Babylone par Cyrus II"
          },
          {
            "period": {
              "start": {
                "year": 37,
                "era": "BC"
              },
              "end": {
                "year": 4,
                "era": "BC",
                "precision": "circa"
              }
            },
            "label": "Règne d’Hérode le Grand en Judée"
          },
          {
            "period": {
              "start": {
                "year": 70,
                "era": "AD"
              }
            },
            "label": "Destruction du second Temple",
            "detail": "Les troupes romaines de Titus prennent Jérusalem."
          }
        ]
      }
    },
    {
      "type": "history",
      "title": "Rome et la Chine des Han",
      "category": "Civilisations",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Comparez le principat d’Auguste aux deux périodes de la dynastie Han. La barre de chaque période suit la même échelle.",
      "importance": 3,
      "history": {
        "version": 1,
        "kind": "parallel",
        "tracks": [
          {
            "name": "Monde romain",
            "events": [
              {
                "period": {
                  "start": {
                    "year": 27,
                    "era": "BC"
                  },
                  "end": {
                    "year": 14,
                    "era": "AD"
                  }
                },
                "label": "Principat d’Auguste"
              },
              {
                "period": {
                  "start": {
                    "year": 98,
                    "era": "AD"
                  },
                  "end": {
                    "year": 117,
                    "era": "AD"
                  }
                },
                "label": "Règne de Trajan"
              }
            ]
          },
          {
            "name": "Chine",
            "events": [
              {
                "period": {
                  "start": {
                    "year": 202,
                    "era": "BC"
                  },
                  "end": {
                    "year": 9,
                    "era": "AD"
                  }
                },
                "label": "Han occidentaux"
              },
              {
                "period": {
                  "start": {
                    "year": 25,
                    "era": "AD"
                  },
                  "end": {
                    "year": 220,
                    "era": "AD"
                  }
                },
                "label": "Han orientaux"
              }
            ]
          }
        ]
      }
    },
    {
      "type": "history",
      "title": "Augustin d’Hippone",
      "category": "Théologie",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Du nord de l’Afrique à Milan, puis de retour en Afrique romaine.",
      "importance": 3,
      "history": {
        "version": 1,
        "kind": "biography",
        "events": [
          {
            "period": {
              "start": {
                "year": 354,
                "era": "AD"
              }
            },
            "label": "Naissance à Thagaste"
          },
          {
            "period": {
              "start": {
                "year": 387,
                "era": "AD"
              }
            },
            "label": "Baptême à Milan",
            "detail": "Augustin reçoit le baptême d’Ambroise."
          },
          {
            "period": {
              "start": {
                "year": 397,
                "era": "AD",
                "precision": "circa"
              },
              "end": {
                "year": 400,
                "era": "AD",
                "precision": "circa"
              }
            },
            "label": "Rédaction des Confessions"
          },
          {
            "period": {
              "start": {
                "year": 430,
                "era": "AD"
              }
            },
            "label": "Mort à Hippone"
          }
        ]
      }
    },
    {
      "type": "history",
      "title": "Athènes et Sparte",
      "category": "Institutions",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Deux cités grecques au Ve siècle av. J.-C. Les institutions évoluent au cours du siècle.",
      "importance": 3,
      "history": {
        "version": 1,
        "kind": "comparison",
        "subjects": [
          {
            "name": "Athènes",
            "period": {
              "start": {
                "year": 500,
                "era": "BC"
              },
              "end": {
                "year": 401,
                "era": "BC"
              }
            }
          },
          {
            "name": "Sparte",
            "period": {
              "start": {
                "year": 500,
                "era": "BC"
              },
              "end": {
                "year": 401,
                "era": "BC"
              }
            }
          }
        ],
        "rows": [
          {
            "aspect": "Assemblée",
            "values": [
              "Ecclésia des citoyens",
              "Assemblée des citoyens spartiates"
            ]
          },
          {
            "aspect": "Conseil",
            "values": [
              "Boulè des Cinq-Cents",
              "Gérousie, avec les deux rois"
            ]
          },
          {
            "aspect": "Magistratures",
            "values": [
              "Stratèges élus, nombreuses charges tirées au sort",
              "Cinq éphores élus annuellement"
            ]
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "La famille d’Isaac",
      "category": "Histoire biblique",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Filiation selon le récit de la Genèse. Le schéma ne propose aucune datation historique pour ces personnages.",
      "importance": 3,
      "source": "Genèse",
      "reference": "21, 1–3 et 25, 19–26",
      "diagram": {
        "version": 1,
        "kind": "family",
        "nodes": [
          {
            "id": "a",
            "label": "Abraham"
          },
          {
            "id": "s",
            "label": "Sara"
          },
          {
            "id": "i",
            "label": "Isaac"
          },
          {
            "id": "r",
            "label": "Rébecca"
          },
          {
            "id": "j",
            "label": "Jacob"
          },
          {
            "id": "e",
            "label": "Ésaü"
          }
        ],
        "edges": [
          {
            "from": "a",
            "to": "i"
          },
          {
            "from": "s",
            "to": "i"
          },
          {
            "from": "i",
            "to": "j"
          },
          {
            "from": "r",
            "to": "j"
          },
          {
            "from": "i",
            "to": "e"
          },
          {
            "from": "r",
            "to": "e"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "Les premiers Capétiens",
      "category": "Histoire de France",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Les dates indiquent les règnes principaux. Certains héritiers ont été associés au trône du vivant de leur père.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "dynasty",
        "nodes": [
          {
            "id": "a",
            "label": "Hugues Capet",
            "period": {
              "start": {
                "year": 987,
                "era": "AD"
              },
              "end": {
                "year": 996,
                "era": "AD"
              }
            }
          },
          {
            "id": "b",
            "label": "Robert II",
            "period": {
              "start": {
                "year": 996,
                "era": "AD"
              },
              "end": {
                "year": 1031,
                "era": "AD"
              }
            }
          },
          {
            "id": "c",
            "label": "Henri Ier",
            "period": {
              "start": {
                "year": 1031,
                "era": "AD"
              },
              "end": {
                "year": 1060,
                "era": "AD"
              }
            }
          }
        ],
        "edges": [
          {
            "from": "a",
            "to": "b",
            "label": "Père de"
          },
          {
            "from": "b",
            "to": "c",
            "label": "Père de"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "Le contrôle des nominations aux États-Unis",
      "category": "Institutions",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Exemple du processus de nomination des juges à la Cour suprême.",
      "importance": 3,
      "source": "Constitution des États-Unis",
      "reference": "Article II, section 2, clause 2",
      "diagram": {
        "version": 1,
        "kind": "institutions",
        "period": {
          "start": {
            "year": 1787,
            "era": "AD"
          }
        },
        "nodes": [
          {
            "id": "p",
            "label": "Président"
          },
          {
            "id": "s",
            "label": "Sénat"
          },
          {
            "id": "j",
            "label": "Juge à la Cour suprême"
          }
        ],
        "edges": [
          {
            "from": "p",
            "to": "s",
            "label": "Propose un nom"
          },
          {
            "from": "s",
            "to": "j",
            "label": "Donne son accord"
          },
          {
            "from": "p",
            "to": "j",
            "label": "Nomme"
          }
        ]
      }
    },
    {
      "type": "diagram",
      "title": "La fin de l’Empire byzantin",
      "category": "Histoire médiévale",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Une chaîne simplifiée des événements de 1453. Elle ne résume pas toutes les causes du déclin byzantin.",
      "importance": 3,
      "diagram": {
        "version": 1,
        "kind": "cause",
        "period": {
          "start": {
            "year": 1453,
            "era": "AD"
          }
        },
        "nodes": [
          {
            "id": "s",
            "label": "Siège ottoman"
          },
          {
            "id": "c",
            "label": "Prise de Constantinople"
          },
          {
            "id": "e",
            "label": "Fin de l’Empire byzantin"
          }
        ],
        "edges": [
          {
            "from": "s",
            "to": "c",
            "label": "Aboutit à"
          },
          {
            "from": "c",
            "to": "e",
            "label": "Marque la"
          }
        ]
      }
    },
    {
      "type": "history",
      "title": "Quatre batailles des guerres médiques",
      "category": "Grèce antique",
      "tags": [
        "Histoire"
      ],
      "learning_date": "2026-12-12",
      "content": "Des plaines de Marathon aux eaux de Salamine, les combats se déroulent aussi bien sur terre que sur mer.",
      "importance": 3,
      "source": "Fond Natural Earth 1:50m · Land. Repères historiques d’après Hérodote, Histoires, livres VI à IX.",
      "url": "https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/",
      "history": {
        "version": 1,
        "kind": "map",
        "period": {
          "start": {
            "year": 490,
            "era": "BC"
          },
          "end": {
            "year": 479,
            "era": "BC"
          }
        },
        "caption": "Localisations approximatives, littoral actuel simplifié. Les points situent les batailles, sans restituer les frontières antiques."
      }
    }
  ]
}
```
