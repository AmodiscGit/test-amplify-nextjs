export const mockTemplate = {
  "template": {
    "pageProperties": {
      "size": [
        595,
        842
      ],
      "margins": {
        "top": 10,
        "right": 25,
        "bottom": 10,
        "left": 25
      },
      "defaults": {
        "rowHeight": 15,
        "font": "TimesRoman",
        "fontSize": 8,
        "rowBorders": {
          "weight": 0.2,
          "color": [
            0,
            0,
            0
          ]
        },
        "contentPadding": {
          "top": 0,
          "right": 5,
          "bottom": 0,
          "left": 5
        },
        "contentLineSpacing": 3,
        "contentBorders": {
          "right": {
            "weight": 0.5,
            "color": [
              0,
              0,
              0
            ]
          }
        }
      }
    },
    "pages": [
      {
        "name": "page1",
        "rows": [
          {
            "rowName": "title",
            "height": 20,
            "marginBottom": 20,
            "border": false,
            "contentBlock": [
              {
                "contentsArray": [
                  {
                    "text": "Movement document for transboundary movements / shipments of waste",
                    "indent": 110,
                    "size": 12,
                    "font": "TimesRomanBold",
                    "alignment": "center"
                  }
                ],
                "colSpan": 12
              }
            ]
          },
          {
            "rowName": "Row 1 . Corresponding to notification No: Shipment No. / Total number of shipments: ",
            "marginBottom": 0,
            "contentBlock": [
              {
                "colSpan": 4,
                "size": 10,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "1. Corresponding to notification No: ",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              },
              {
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "{{notificationNo}}",
                    "font": "HelveticaBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ],
                "colSpan": 2
              },
              {
                "colSpan": 6,
                "contentsArray": [
                  {
                    "text": "2. Shipment No. / Total number of shipments: {{shipmentNo}} / {{totalShipments}}",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "Row 2 Exporter / Importer",
            "height": 95,
            "marginBottom": 0,
            "contentBlock": [
              {
                "columnName": "Exporter - notifier",
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "3. Exporter - notifier",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expRegistration}}",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Name:",
                    "marginTop": 4,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expName}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Address:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr1}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expAddr2}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr3}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Contact person:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expContactPerson}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Tel:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 1992 666257",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Fax:  0044 7092 356857",
                    "indent": 175,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "E-mail:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "tfs@andusia.co.uk",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ],
                "colSpan": 6
              },
              {
                "columnName": "Importer - consignee",
                "colSpan": 6,
                "contentsArray": [
                  {
                    "text": "4. Importer - consignee",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expRegistration}}",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Name:",
                    "marginTop": 4,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expName}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Address:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr1}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expAddr2}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr3}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Contact person:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expContactPerson}}",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Tel:  0044 1992 666257",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Fax:  0044 7092 356857",
                    "indent": 110,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "E-mail:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "tfs@andusia.co.uk",
                    "indent": 65,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "Row 3 Actual qty and Date",
            "marginBottom": 0,
            "contentBlock": [
              {
                "contentsArray": [
                  {
                    "text": "5. Actual quantity:",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "indent": 85,
                    "text": "Tonnes 28",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ],
                "colSpan": 6,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                }
              },
              {
                "contentsArray": [
                  {
                    "text": "6. Actual date of shipment:",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "indent": 120,
                    "text": "{DATE OF COLLECTION}",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ],
                "colSpan": 6
              }
            ]
          },
          {
            "rowName": "Row 4 Packaging",
            "height": 25,
            "marginBottom": 0,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "7. Packaging:",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Special handling requirements:",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              }
            ]
          },
          {
            "rowName": "Carriers",
            "height": 105,
            "marginBottom": 0,
            "contentBlock": [
              {
                "name": "Carrier 1",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "8. (a) 1st Carrier ",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Registration No:",
                    "marginTop": 2,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "XXXXXXX",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Name:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expName}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Address:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr1}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expAddr2}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr3}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Tel:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 1992 666257",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Fax:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 7092 356857",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "E-mail:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "tfs@andusia.co.uk",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              },
              {
                "name": "Carrier 2",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "8. (b) 2nd Carrier: ",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Registration No:",
                    "marginTop": 2,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "XXXXXXX",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Name:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expName}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Address:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr1}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expAddr2}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr3}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Tel:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 1992 666257",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Fax:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 7092 356857",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "E-mail:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "tfs@andusia.co.uk",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              },
              {
                "name": "Carrier 3",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "8. (c) 3rd Carrier ",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Registration No:",
                    "marginTop": 2,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "XXXXXXX",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Name:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expName}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Address:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr1}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "{{expAddr2}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "{{expAddr3}}",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Tel:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 1992 666257",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Fax:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "0044 7092 356857",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "E-mail:",
                    "indent": 0,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "tfs@andusia.co.uk",
                    "indent": 40,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "Row 6 To be completed by",
            "marginBottom": 0,
            "height": 15,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "------- To be completed by carrier’s representative --------",
                    "font": "TimesRomanItalic",
                    "indent": 100,
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "Row 7 means of transport",
            "height": 35,
            "marginBottom": 0,
            "contentBlock": [
              {
                "name": "Means of transport 1",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "Means of transport (1):",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Date of transfer",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Signature",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              },
              {
                "name": "2",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "Means of transport (1):",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Date of transfer",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Signature",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              },
              {
                "columnName": "3",
                "colSpan": 4,
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "contentsArray": [
                  {
                    "text": "Means of transport (1):",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Date of transfer",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Signature",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              }
            ]
          },
          {
            "rowName": "2 column layout row...",
            "height": 240,
            "marginBottom": 0,
            "border": {},
            "layoutColumns": [
              {
                "name": "Left column",
                "colspan": 6,
                "rows": [
                  {
                    "rowName": "9. Waste generator(s)",
                    "marginBottom": 0,
                    "height": 100,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "9. Waste generator(s) – producer(s)",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(4; 5; 6): ",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "Registration No:  X TFS / Producer ",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Name:  X TFS / Producer",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Address:  X TFS / Producer",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Contact person:  X TFS / Producer",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Tel: X TFS / Producer Fax: ",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "E-mail:  X TFS / Producer",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Site of generation (2): X TFS / Producer",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          }
                        ]
                      }
                    ]
                  },
                  {
                    "rowName": "Disposal facility",
                    "marginBottom": 0,
                    "height": 100,
                    "contentBlock": [
                      {
                        "colSpan": 120,
                        "contentsArray": [
                          {
                            "text": "10. Disposal facility",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "boxSize": 10,
                            "marginTop": 2,
                            "newLine": false
                          },
                          {
                            "text": "or recovery facility",
                            "indent": 110,
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "boxSize": 10,
                            "marginTop": 2,
                            "marginLeft": 10,
                            "Xindent": 40,
                            "newLine": false
                          },
                          {
                            "text": "Registration No: X TFS / End Plant",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Name:  X TFS / End Plan",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Address:  X TFS / End Plan",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Contact person:  X TFS / End Plan",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Tel: X TFS / End Plan Fax: ",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "E-mail:  X TFS / End Plan",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Actual site of disposal/recovery (2): X TFS / End Plan",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          }
                        ]
                      }
                    ]
                  },
                  {
                    "rowName": "11. Disposal /recovery operation(s)",
                    "marginBottom": 0,
                    "height": 40,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "Disposal /recovery operation(s) ",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "D-code / R-code (1): X TFS",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          }
                        ]
                      }
                    ]
                  }
                ]
              },
              {
                "name": "Right column",
                "colspan": 6,
                "rows": [
                  {
                    "rowName": "Designation and composition",
                    "marginBottom": 0,
                    "height": 45,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "12. Designation and composition of the waste",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(2):",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          }
                        ]
                      }
                    ]
                  },
                  {
                    "rowName": "Physical characteristics ",
                    "marginBottom": 0,
                    "height": 25,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "13. Physical characteristics:",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(1):",
                            "font": "TimesRomanItalic",
                            "alignment": "left",
                            "newLine": false
                          }
                        ]
                      }
                    ]
                  },
                  {
                    "rowName": "14. Waste identification ",
                    "marginBottom": 0,
                    "height": 170,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "14. Waste identification",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": " (fill in relevant codes)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "marginTop": 5,
                            "text": "(i)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Basel Annex VIII (or IX if applicable):",
                            "marginTop": 5,
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "Not listed",
                            "indent": 180,
                            "marginTop": 5,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(ii)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "OECD code (if different from (i)):",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "Not listed",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(iii)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "EC list of wastes:",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "{DATA}",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(iv)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "National code in country of export:",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "NA",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(v)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "National code in country of import:",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "NA",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(vi)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Other (specify):",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "NA",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(vii)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Y-code:",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "{DATA}",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(viii)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "H-code:",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "    (1):",
                            "font": "TimesRomanItalic",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "{DATA}",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(ix)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "UN Class",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "    (1):",
                            "font": "TimesRomanItalic",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "{DATA}",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(x)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "UN Number",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "NA",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(xi)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "UN Shipping name",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "NA",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "(xii)",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Customs code(s) (HS)",
                            "indent": 20,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "{DATA}",
                            "indent": 180,
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": false
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          },
          {
            "rowName": "15. Exporter’s – notifier’s / generator’s – producer’s (4)  declaration: ",
            "marginBottom": 0,
            "height": 70,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "15. Exporter’s – notifier’s / generator’s – producer’s",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "(4)",
                    "font": "TimesRomanItalic",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "declaration:",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "I certify that the information is complete and correct to my best knowledge. I also certify that legally enforceable written contractual obligations",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "have been entered into, that any applicable insurance or other financial guarantee is in force covering the transboundary movement and that all",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "necessary consents have been received from the competent authorities of the countries concerned.",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Name: Chris May",
                    "marginTop": 6,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Date: {DATA}",
                    "indent": 200,
                    "marginTop": 6,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "Signature: {DATA}",
                    "indent": 400,
                    "marginTop": 6,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "For use by any person involved in the transboundary movement in case additional information is required",
            "marginBottom": 0,
            "height": 20,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "16. For use by any person involved in the transboundary movement in case additional information is required",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "17. Shipment received by importer – consignee (if not facility): \t",
            "marginBottom": 0,
            "height": 20,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "17. Shipment received by importer – consignee (if not facility):",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "TO BE COMPLETED BY DISPOSAL / RECOVERY FACILITY",
            "marginBottom": 0,
            "height": 15,
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "TO BE COMPLETED BY DISPOSAL / RECOVERY FACILITY",
                    "indent": 90,
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "2 column Shipment received",
            "height": 100,
            "marginBottom": 0,
            "border": {},
            "layoutColumns": [
              {
                "name": "Left column",
                "colspan": 8,
                "rows": [
                  {
                    "rowName": "18. Shipment received",
                    "marginBottom": 0,
                    "height": 100,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "18. Shipment received at disposal facility",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "or recovery facility",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "Date of reception:",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Quantity received:",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Approximate date of disposal/recovery:",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Disposal/recovery operation (1):",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Name:",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Date:",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          },
                          {
                            "text": "Signature",
                            "font": "TimesRoman",
                            "alignment": "left",
                            "newLine": true
                          }
                        ]
                      }
                    ]
                  }
                ]
              },
              {
                "name": "Left column",
                "colspan": 4,
                "rows": [
                  {
                    "rowName": "19. I certify that the ",
                    "marginBottom": 0,
                    "height": 100,
                    "contentBlock": [
                      {
                        "colSpan": 12,
                        "contentsArray": [
                          {
                            "text": "19. I certify that the disposal/recovery of the",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": false
                          },
                          {
                            "text": "waste described above has been completed.",
                            "font": "TimesRomanBold",
                            "alignment": "left",
                            "newLine": true
                          }
                        ]
                      }
                    ]
                  }
                ]
              }
            ]
          }
        ]
      },
      {
        "name": "page2",
        "rows": [
          {
            "rowName": "FOR USE BY CUSTOMS OFFICES (if required by national legislation)",
            "marginBottom": 0,
            "bgColor": {
              "r": 0.9,
              "g": 0.9,
              "b": 0.9
            },
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "FOR USE BY CUSTOMS OFFICES (if required by national legislation) (if required by national legislation)",
                    "indent": 90,
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          },
          {
            "rowName": "20. Country of export – 21. Country of import",
            "marginBottom": 0,
            "height": 100,
            "bgColor": {
              "r": 0.9,
              "g": 0.9,
              "b": 0.9
            },
            "contentBlock": [
              {
                "borders": {
                  "right": {
                    "weight": 0.5,
                    "color": [
                      0,
                      0,
                      0
                    ]
                  }
                },
                "colSpan": 6,
                "contentsArray": [
                  {
                    "text": "20. Country of export – dispatch or customs office of exit",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "The waste described in this movement document left the country on:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Signature:",
                    "marginTop": 10,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Stamp:",
                    "marginTop": 10,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              },
              {
                "colSpan": 6,
                "contentsArray": [
                  {
                    "text": "21. Country of import – destination or customs office of entry",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  },
                  {
                    "text": "The waste described in this movement document entered the country on:",
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Signature:",
                    "marginTop": 10,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  },
                  {
                    "text": "Stamp:",
                    "marginTop": 10,
                    "font": "TimesRoman",
                    "alignment": "left",
                    "newLine": true
                  }
                ]
              }
            ]
          },
          {
            "rowName": "22. Stamps of customs offices of transit countries",
            "marginBottom": 0,
            "bgColor": {
              "r": 0.9,
              "g": 0.9,
              "b": 0.9
            },
            "contentBlock": [
              {
                "colSpan": 12,
                "contentsArray": [
                  {
                    "text": "22. Stamps of customs offices of transit countries",
                    "font": "TimesRomanBold",
                    "alignment": "left",
                    "newLine": false
                  }
                ]
              }
            ]
          }
        ]
      }
    ]
  }
}
