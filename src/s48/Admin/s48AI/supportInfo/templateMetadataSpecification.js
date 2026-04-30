const templateBuilderDocumentation = {
  overview: {
    purpose: 'Comprehensive guide for AI systems to understand and build AndusiaV2 form templates',
    description:
      'This document describes the complete control system, property definitions, and template structure for building dynamic forms in the AndusiaV2 platform',
    templateStructure: 'Templates are JSON arrays containing control definitions that render into interactive forms',
    dataObjectSystem:
      "The entire system is based around specializable objects with nameSpaces (e.g., 'S48.SYS.SECURITY.USERS.USER' or 'CENTRUS.CONTACT') and optional states using '>>' notation (e.g., 'CENTRUS.LOAD>>PENDING')"
  },

  controlTypes: {
    layout: [
      {
        type: 'TABS',
        component: 'TabControl',
        description: 'Creates a tabbed interface with multiple content panels',
        props: ['controls', 'children', 'defaultTab', 'tabStyle'],
        usage:
          'Use to organize content into logical sections. Set autoCard: false to disable automatic card wrapping, Add sub controls to represent each tab (only needing a key and a label) then add the tab contents into this sub controls controls:[] property',
        examples: {
          basic: { key: 'HAULIERTABS', type: 'TABS', controls: [] },
          nested: { key: 'LOADSSUBTABS', type: 'TABS', controls: [] }
        }
      },
      {
        type: 'CARD',
        component: 'CardControl',
        description: 'Material-UI Card container with title and content areas, elevated visual grouping',
        props: ['label', 'children', 'elevation', 'variant', 'style'],
        usage: 'Use to group related content with visual separation. Can be made sticky with absoluteTop',
        examples: {
          basic: { key: 'HEADERCARD', type: 'CARD', label: 'Customer Details' },
          sticky: {
            key: 'HEADERCARD',
            type: 'CARD',
            absoluteTop: '0px',
            style: { height: '250px', boxShadow: '0px 4px 20px rgba(0,0,0,0.12)' }
          }
        }
      },
      {
        type: 'BOX',
        component: 'BoxControl',
        description: 'Flexible box container for custom layouts',
        props: ['children', 'sx'],
        usage: 'Use for custom styling and layout requirements'
      },
      {
        type: 'ACCORDION',
        component: 'AccordionControl',
        description: 'Expandable/collapsible section with header and content',
        props: ['label', 'children', 'defaultExpanded'],
        usage: 'Use for optional or advanced settings that can be hidden'
      },
      {
        type: 'ALERT',
        component: 'AlertControl',
        description: 'Displays alert/notification messages with severity levels',
        props: ['severity', 'label', 'closable'],
        usage: 'Use for important notifications, warnings, or information',
        examples: {
          info: {
            key: 'SCHEDULEAMENDALERT',
            type: 'ALERT',
            label: 'This area is to enter any weekly load exceptions...'
          }
        }
      },

      {
        type: 'DIVIDER',
        component: 'Divider',
        description: 'Horizontal divider line with optional label',
        props: ['label'],
        usage: 'Use to visually separate form sections'
      },
      {
        type: 'TYPO',
        component: 'Typography',
        description: 'Typography element for text display with Material-UI styling',
        props: ['label', 'variant'],
        usage: 'Use for headings, descriptions, or informational text'
      },
      {
        type: 'SPACE',
        component: 'Grid',
        description: 'Empty grid item used for spacing',
        props: ['colsize'],
        usage: 'Use to add whitespace between controls'
      },
      {
        type: 'SPACER',
        component: 'Grid',
        description: 'Alias for SPACE - empty grid item for spacing',
        props: ['colsize'],
        usage: 'Same as SPACE'
      },
      {
        type: 'BUTTON',
        component: 'ButtonDynamic',
        description: 'Interactive button with configurable actions',
        props: ['label', 'buttonType', 'onClick', 'confirm'],
        usage: 'Use for standalone actions or custom operations'
      }
    ],

    input: [
      {
        type: 'STR',
        component: 'TextInputControl',
        description: 'Standard text input field for string data',
        props: ['label', 'rows', 'maxLength', 'defaultValue', 'setname'],
        usage:
          "Use for names, descriptions, single-line text. Set 'rows' for multiline textarea. Set 'setname: true' to use value as object name",
        examples: {
          singleLine: { key: 'firstName', type: 'STR', label: 'First Name', colsize: 6 },
          multiLine: { key: 'notes', type: 'STR', label: 'Notes', rows: 3 },
          withValidation: {
            key: 'companykey',
            type: 'STR',
            label: 'Company Key',
            validation: { mandatory: { message: 'Company key mandatory' } }
          }
        }
      },
      {
        type: 'TXT',
        component: 'TextInputControl',
        description: 'Alias for STR - text input field',
        props: ['label', 'rows', 'maxLength', 'defaultValue'],
        usage: 'Same as STR'
      },
      {
        type: 'DEFAULT',
        component: 'TextInputControl',
        description: 'Default fallback input type, renders as text input',
        props: ['label', 'rows', 'maxLength', 'defaultValue'],
        usage: 'Fallback when no specific type is defined'
      },
      {
        type: 'EMAIL',
        component: 'EmailInputControl',
        description: 'Email input with built-in validation and web search integration',
        props: ['label', 'defaultValue', 'webSearch'],
        usage: 'Use for email addresses with automatic validation. Set webSearch: true for Google search button'
      },
      {
        type: 'NUM',
        component: 'NumberInputControl',
        description: 'Numeric input field with validation and constraints',
        props: ['label', 'min', 'max', 'step', 'defaultValue'],
        usage: 'Use for quantities, prices, numeric values. Set min/max for validation',
        examples: {
          basic: { key: 'totalcommitment', type: 'NUM', label: 'Total contract tonnage' },
          withConstraints: { key: 'defaultexch', type: 'NUM', colsize: 4, label: 'Default exchange', min: 0, max: 100 }
        }
      },
      {
        type: 'LOOKUP',
        component: 'LookupInputControl',
        description: 'Dropdown selection field with predefined options',
        props: ['label', 'lookup', 'optionsUrl', 'multiple'],
        usage: 'Use for selecting from predefined lists. Set lookup.options array or optionsUrl for dynamic options',
        examples: {
          simpleOptions: {
            key: 'category',
            type: 'LOOKUP',
            lookup: { options: ['Technology', 'Finance', 'Healthcare'] }
          },
          withLabels: { key: 'category', type: 'LOOKUP', lookup: { options: [{ value: 'TECH', label: 'Technology' }] } }
        }
      },
      {
        type: 'TIMEZONEDISPLAY',
        component: 'TimeZoneControl',
        description: 'Timezone selector with world timezone support',
        props: ['label', 'defaultValue'],
        usage: 'Use for timezone selection in global applications'
      },
      {
        type: 'BOOL',
        component: 'CheckboxInputControl',
        description: 'Checkbox for boolean true/false values',
        props: ['label', 'defaultValue'],
        usage: 'Use for yes/no, enabled/disabled, or toggle options',
        examples: {
          basic: { key: 'isActive', type: 'BOOL', label: 'Active Customer', defaultValue: true },
          settings: { key: 'includesat', type: 'BOOL', label: 'Include Saturday' }
        }
      },
      {
        type: 'OBJREF',
        component: 'ObjReferenceControl',
        description: 'Non-editable reference to another object with popup preview',
        props: ['label', 'lookup.nameSpace', 'lookup.template', 'lookup.showpop'],
        usage: 'Use to display linked objects without editing capability. Set lookup.showpop: false to disable popup'
      },
      {
        type: 'OBJLOOKUP',
        component: 'ObjLookupInputControl',
        description: 'Editable object lookup field with search and selection',
        props: ['label', 'lookup.nameSpace', 'lookup.template', 'lookup.showLink'],
        usage: 'Use to select and link to other objects in the system',
        examples: {
          basic: {
            key: 'organisationid',
            type: 'OBJLOOKUP',
            lookup: { nameSpace: 'CENTRUS.ORG.SUPPLIER', optionLabel: 'company' }
          },
          withTransform: { key: 'organisationid', type: 'OBJLOOKUP', transform: { parentId: '${obId}' } }
        }
      },
      {
        type: 'OBJLOOKUPADV',
        component: 'ObjectLookupAdvancedControl',
        description: 'Advanced object lookup with multiple source filtering',
        props: ['label', 'lookupAdvanced.lookups'],
        usage: 'Use when selecting from multiple different object types with custom transforms',
        examples: {
          multiSource: {
            key: 'company',
            type: 'OBJLOOKUPADV',
            lookupAdvanced: {
              lookups: [
                { name: 'Suppliers', primaryKey: 'CENTRUS.ORG.SUPPLIER', listDisplayKey: 'company' },
                { name: 'Hauliers', primaryKey: 'CENTRUS.ORG.HAULIER', listDisplayKey: 'company' }
              ]
            }
          }
        }
      },
      {
        type: 'OBJLOOKUPEDIT',
        component: 'ObjReferenceEditableControl',
        description: 'Editable object reference with inline editing capability',
        props: ['label', 'lookup.editable', 'lookup.nameSpace'],
        usage: 'Use when referenced objects can be modified inline'
      },
      {
        type: 'DATEPICK',
        component: 'DatePickerInputControl',
        description: 'Date and time picker with formatting options',
        props: ['label', 'dateFormat', 'timeFormat', 'defaultValue'],
        usage: 'Use for dates, times, or datetime values. Set dateFormat/timeFormat for display',
        examples: {
          basic: { key: 'startdate', type: 'DATEPICK', label: 'Start date' },
          withValidation: {
            key: 'enddate',
            type: 'DATEPICK',
            label: 'End date',
            validation: { mandatory: { message: 'End date is mandatory' } }
          }
        }
      },
      {
        type: 'DATEDISP',
        component: 'LocalDateDisplay',
        description: 'Read-only formatted date display',
        props: ['label', 'dateFormat'],
        usage: 'Use to display dates in a specific format without editing'
      },
      {
        type: 'RANGEWEEKS',
        component: 'RangeWeeksControl',
        description: 'Week range selector for scheduling with automatic calculation',
        props: ['label', 'startDate', 'endDate', 'fromKey', 'toKey', 'persistence'],
        usage: 'Use for selecting week ranges or scheduling periods. Links to date fields via fromKey/toKey',
        examples: {
          basic: {
            key: 'periodinweeks',
            type: 'RANGEWEEKS',
            fromKey: 'startdate',
            toKey: 'enddate',
            persistence: { winProp: 'weeksperiod' }
          }
        }
      },
      {
        type: 'URLDISP',
        component: 'URLDisplay',
        description: 'URL display with clickable link functionality',
        props: ['label', 'urlPattern'],
        usage: 'Use to display and link to web addresses. urlPattern can include ${fieldName} placeholders'
      },
      {
        type: 'CALCSIMPLE',
        component: 'CalculationSimpleControl',
        description: 'Simple calculated field based on form data with expression evaluation',
        props: ['label', 'calculation.expression', 'calculation.decimalPlaces'],
        usage:
          'Use for calculations based on other form fields. Support mathematical expressions with ${fieldName} syntax',
        examples: {
          division: {
            key: 'loadsperweek',
            type: 'CALCSIMPLE',
            calculation: { expression: '${weeklycommitment}/${averagepayload}', decimalPlaces: 1 }
          },
          multiplication: {
            key: 'estannual',
            type: 'CALCSIMPLE',
            calculation: { expression: '${weeklycommitment}*50' }
          }
        }
      },
      {
        type: 'COLORPICKER',
        component: 'ColorPickerControl',
        description: 'Color selection field with picker interface',
        props: ['label', 'defaultColor'],
        usage: 'Use for theme colors, styling, or visual preferences'
      },
      {
        type: 'JSON',
        component: 'JSONInput',
        description: 'JSON structure editor with validation',
        props: ['label', 'schema'],
        usage: 'Use for structured data input or configuration. Often used with devOnly: true for debugging',
        examples: {
          debug: { key: 'priceamends', type: 'JSON', devOnly: true }
        }
      }
    ],

    dataDisplay: [
      {
        type: 'TICKETHEADER',
        component: 'TicketHeader',
        description: 'Shows ticket information and open ticket count for objects',
        props: ['ticketId'],
        usage: 'Use to display ticket status and count for support systems'
      },
      {
        type: 'CALCTEXT',
        component: 'CalcText',
        description: 'Read-only text with calculated values from form data',
        props: ['label', 'calc.logic'],
        usage: 'Use to display computed values, totals, or aggregations. calc.logic defines the calculation'
      }
    ],

    files: [
      {
        type: 'FILE',
        component: 'FileManager',
        description: 'File upload and management with preview and categorization',
        props: ['label', 'accept', 'multiple'],
        usage: 'Use for document uploads, images, or attachments. Set accept for file type filtering',
        examples: {
          documents: { key: 'haulierdocs', type: 'FILE', label: 'Documents' },
          contracts: { key: 'producercontractfiles', type: 'FILE', label: 'Contract Files' }
        }
      },
      {
        type: 'FILES',
        component: 'FileManager',
        description: 'Alias for FILE - file upload and management',
        props: ['label', 'accept', 'multiple'],
        usage: 'Same as FILE'
      }
    ],

    lists: [
      {
        type: 'LISTGRID',
        component: 'ListGridControl',
        description: 'Data grid displaying tabular data with sorting, filtering and CRUD operations',
        props: ['listConfig', 'useListConfig', 'columns', 'data', 'hideHeader'],
        usage: 'Use to display structured data in table format. Configure via useListConfig for dynamic data',
        examples: {
          parentList: {
            key: 'CONTACTSLIST',
            type: 'LISTGRID',
            useListConfig: { listType: 'parentListsNameSpace', nameSpace: 'CENTRUS.CONTACT' }
          },
          siloList: {
            key: 'LANESLIST',
            type: 'LISTGRID',
            useListConfig: { listType: 'siloDLists', siloValue: 'obId', nameSpace: 'CENTRUS.ROUTE.LANE' }
          }
        }
      },
      {
        type: 'LINKLIST',
        component: 'LinkControl',
        description: 'Manages relationships between objects with linking capabilities',
        props: ['linklist.buttonText', 'linklist.direction', 'linklist.lookups', 'linklist.reason'],
        usage: 'Use for creating and managing object relationships with custom keywords/roles',
        examples: {
          relationships: {
            key: 'CONTACTLINKS',
            type: 'LINKLIST',
            linklist: {
              buttonText: 'Link Contact to entity',
              direction: 'parents',
              lookups: [{ name: 'Contacts', nameSpace: 'CENTRUS.CONTACT' }],
              keywordOptions: ['Weigh Bridge', 'Operations']
            }
          }
        }
      },
      {
        type: 'CHILDLIST',
        component: 'ChildTableControl',
        description: 'Table displaying child objects with editing capabilities',
        props: ['childKey', 'template'],
        usage: 'Use for one-to-many relationships like order items'
      }
    ],

    special: [
      {
        type: 'CUSTOM',
        component: 'CustomTemplateControl',
        description: 'Custom control using user-defined templates and business logic',
        props: ['template'],
        usage: 'Use for specialized controls not covered by standard types. Often business-specific components',
        examples: {
          schedule: { key: 'ProducerCostSchedule', type: 'CUSTOM' },
          modes: { key: 'TransportModes', type: 'CUSTOM' }
        }
      },
      {
        type: 'HTMLFRAME',
        component: 'HTMLFrameControl',
        description: 'Embedded iframe for external content',
        props: ['frameSettings.url', 'frameSettings.height'],
        usage: 'Use to embed external websites or applications'
      },
      {
        type: 'WORKFLOWDIAGRAM',
        component: 'WorkflowDiagram',
        description: 'Visual workflow diagram display',
        props: ['workflowId'],
        usage: 'Use to display process flows or workflow states'
      },
      {
        type: 'WORKFLOWGO',
        component: 'WorkflowGoDiagram',
        description: 'Enhanced Go-based workflow diagram with interactions',
        props: ['workflowId'],
        usage: 'Use for interactive workflow visualization'
      },
      {
        type: 'TEMPLATEDESIGNER',
        component: 'TemplateDesigner',
        description: 'Interface for creating and editing form templates',
        props: ['templateId'],
        usage: 'Use for administrative template management'
      },
      {
        type: 'CHUNK',
        component: 'ChunkControl',
        description: "Embeds another object's template within current form",
        props: ['obId'],
        usage: 'Use to include reusable template sections',
        examples: {
          embedded: { key: 'LOADSHEDULECHUNK', type: 'CHUNK', obId: 'APRBFEPKEW' }
        }
      }
    ]
  },

  commonProps: {
    key: {
      type: 'string',
      description: 'Unique identifier for the control, used in data binding and event handling',
      required: true,
      conventions: {
        layout: "Use UPPERCASE (e.g., 'HEADERCARD', 'HAULIERTABS')",
        input: "Use lowercase for data fields (e.g., 'firstname', 'companykey')",
        files: "Use lowercase (e.g., 'haulierdocs', 'contactfiles')",
        lists: "Use UPPERCASE (e.g., 'CONTACTSLIST', 'LANESLIST')",
        special: "Use camelCase (e.g., 'mySpecialControl')"
      }
    },
    colsize: {
      type: 'number',
      description: 'Grid column width (1-12) using Material-UI grid system',
      notes: 'Use 12 for full width, 6 for half, 4 for third, 3 for quarter, 2 for sixth. For spacing use SPACE type',
      default: 12,
      examples: [
        'colsize: 12 - Full width (default)',
        'colsize: 6 - Half width, two per row',
        'colsize: 4 - Third width, three per row',
        'colsize: 3 - Quarter width, four per row',
        'colsize: 2 - Sixth width, six per row'
      ]
    },
    label: {
      type: 'string',
      description: 'Display text for the control, shown as field label or content'
    },
    tooltip: {
      type: 'string',
      description: 'Text shown when hovering over the control for additional guidance'
    },
    hidden: {
      type: 'boolean',
      description: 'Whether the control is hidden from view'
    },
    visible: {
      type: 'boolean|object',
      description: 'Controls field visibility with simple boolean or complex conditional logic',
      options: {
        simple: 'true/false for basic visibility',
        conditional: {
          required: 'Array of field keys that must have values',
          conditions: 'Complex logic expression for visibility',
          value: 'Direct boolean value'
        }
      }
    },
    sticky: {
      type: 'boolean',
      description: 'Makes the control stick to the top when scrolling'
    },
    absoluteTop: {
      type: 'string',
      description: "Sets a specific top position for sticky elements (e.g., '0px', '60px')",
      examples: {
        headerCard: { absoluteTop: '0px' }
      }
    },
    readonly: {
      type: 'boolean',
      description: 'Makes input fields read-only with visual styling indication'
    },
    defaultValue: {
      type: 'any',
      description: 'Default value when field is empty or undefined'
    },
    devOnly: {
      type: 'boolean',
      description: 'Only shows the control in development mode',
      usage: 'Use for debugging controls like JSON editors'
    },
    autoCard: {
      type: 'boolean',
      description: 'For TAB controls, whether to automatically wrap content in cards',
      default: true,
      usage: 'Set to false to prevent automatic card wrapping in tabs'
    }
  },

  visibilitySystem: {
    description: 'Comprehensive visibility control system with multiple condition types',

    simpleVisibility: {
      description: 'Basic boolean visibility control',
      examples: {
        hidden: { visible: false },
        shown: { visible: true }
      }
    },

    conditionalVisibility: {
      valuesVisibility: {
        description: 'Show/hide based on field value conditions',
        supportedConditions: [
          'EQUALS',
          'NOT_EQUALS',
          'EXISTS',
          'NOT_EXISTS',
          'INCLUDES',
          'STARTS_WITH',
          'GT',
          'GTE',
          'LT',
          'LTE',
          'REGEX'
        ],
        examples: {
          single: { valuesVisibility: { key: 'email', value: '', condition: 'NOT_EQUALS' } },
          multiple: {
            valuesVisibility: [
              { key: 'status', value: 'ACTIVE', condition: 'EQUALS' },
              { key: 'type', value: 'PREMIUM', condition: 'EQUALS' }
            ]
          }
        }
      },

      requiredFields: {
        description: 'Show only when specified fields have values',
        examples: {
          basic: { visible: { required: ['firstname', 'lastname'] } }
        }
      },

      complexConditions: {
        description: 'Advanced logic expressions using runLogic',
        examples: {
          expression: { visible: { conditions: "formObject.status === 'ACTIVE' && formObject.type === 'USER'" } }
        }
      },

      namespaceVisibility: {
        description: 'Show based on object namespace',
        examples: {
          namespace: { nsVisibility: ['CENTRUS.CONTACT', 'CENTRUS.ORG'] }
        }
      }
    }
  },

  disabledSystem: {
    description: 'System for disabling controls based on conditions',

    simpleDisabled: {
      description: 'Basic boolean disabled state',
      examples: {
        disabled: { disabled: true },
        readonlyAlias: { readonly: true }
      }
    },

    conditionalDisabled: {
      valuesDisable: {
        description: 'Disable based on field value conditions (same syntax as valuesVisibility)',
        examples: {
          conditional: { valuesDisable: { key: 'status', value: 'LOCKED', condition: 'EQUALS' } }
        }
      },

      requiredForEnable: {
        description: 'Disable when required fields are empty',
        examples: {
          requireFields: { disabled: { required: ['firstname', 'email'] } }
        }
      }
    }
  },

  validationSystem: {
    description: 'Comprehensive validation system with multiple rule types',

    validationTypes: {
      mandatory: {
        description: 'Required field validation',
        props: ['message', 'disableSave'],
        examples: {
          basic: { validation: { mandatory: { message: 'This field is required' } } },
          blockSave: { validation: { mandatory: { message: 'Required', disableSave: true } } }
        }
      },

      regex: {
        description: 'Pattern-based validation using regular expressions',
        props: ['pattern', 'message', 'allowEmpty'],
        examples: {
          email: {
            validation: {
              regex: { pattern: '^[A-Za-z0-9_.+-]+@[A-Za-z0-9-]+\\.[A-Za-z]{2,}$', message: 'Invalid email' }
            }
          },
          nameFormat: {
            validation: {
              regex: { pattern: '^[A-Z][a-z]+(?: [A-Z][a-z]+)*$', message: 'Name should start with capital' }
            }
          }
        }
      },

      custom: {
        description: 'Custom validation logic',
        examples: {
          condition: { validation: { condition: { message: 'Custom validation failed' } } }
        }
      }
    }
  },

  advancedProperties: {
    style: {
      type: 'object',
      description: 'Custom styling options for control appearance',
      supportedProperties: {
        backgroundColor: "Background color using theme palette (e.g., 'primary.main') or hex values",
        backgroundColorOpacity: 'Opacity level (0-1) for background transparency',
        color: 'Text color using theme palette or hex values',
        fontWeight: 'Font weight (normal, bold, 100-900)',
        textAlign: 'Text alignment (left, center, right)',
        fontSize: 'Font size in pixels or theme units',
        margin: 'Outer spacing around control',
        marginTop: "Top margin only (e.g., '20px')",
        marginBottom: 'Bottom margin only',
        padding: 'Inner spacing within control',
        fieldSizing: 'Control sizing options (boolean for auto-sizing)',
        height: "Fixed height (e.g., '250px')",
        boxShadow: "Shadow effects (e.g., '0px 4px 20px rgba(0,0,0,0.12)')"
      },
      examples: {
        highlighted: { style: { backgroundColor: 'primary.main', backgroundColorOpacity: 0.1 } },
        stickyCard: { style: { height: '250px', boxShadow: '0px 4px 20px rgba(0,0,0,0.12)' } }
      }
    },

    lookup: {
      type: 'object',
      description: 'Configuration for object reference and lookup fields',
      properties: {
        options: 'Array of predefined options for LOOKUP controls',
        nameSpace: 'Namespace for object lookups and filtering',
        template: 'Template for displaying referenced objects',
        optionLabel: 'Field to use as display label',
        showpop: 'Whether to show popup preview on hover (default: true)',
        showLink: 'Whether to show link to open referenced object',
        popPinned: 'Whether popup stays visible permanently',
        editable: 'Whether referenced objects can be edited inline'
      }
    },

    webIntegration: {
      webSearch: {
        type: 'boolean',
        description: 'Adds Google search button for field value',
        examples: {
          enabled: { webSearch: true }
        }
      },
      openWeb: {
        type: 'object',
        description: 'Configuration for custom web URL integration',
        properties: {
          pattern: 'URL pattern with ${fieldName} placeholder substitution',
          toolTip: 'Tooltip text for web integration button',
          icon: 'Icon name for web integration button'
        },
        examples: {
          companiesHouse: {
            openWeb: {
              toolTip: 'Open Companies House',
              icon: 'cib:gov-uk',
              pattern: 'https://find-and-update.company-information.service.gov.uk/company/${companyreg}'
            }
          }
        }
      },
      openMap: {
        type: 'boolean|object',
        description: 'Google Maps integration for location fields',
        note: 'The pattern cold be a template. For example ${addressLine1},${city},${postcode}',
        examples: {
          simple: { openMap: true },
          custom: { openMap: { pattern: 'search pattern with ${fieldName}' } }
        }
      }
    },

    icons: {
      type: 'string',
      description: 'Icon displayed with the field',
      ifPossible: 'look up available icons from iconify',
      examples: {
        phone: { icon: 'line-md:phone' },
        email: { icon: 'ic:outline-email' },
        web: { icon: 'mdi:web-box' }
      }
    },

    transform: {
      type: 'object',
      description: 'Data transformation when creating related objects',
      examples: {
        setParent: { transform: { parentId: '${obId}' } },
        setCategory: { transform: { category: 'SUPPLIER', parentId: '${obId}' } },
        setFullAddress: { transform: { fullAddress: '${address1}, ${address2}, ${city}, ${postcode}' } }
      }
    },

    setname: {
      type: 'boolean',
      description: "Use this field's value as the object's display name",
      usage: 'Set to true for primary identifier fields'
    },

    info: {
      type: 'string',
      description: 'Information text shown on hover for user guidance',
      examples: {
        guidance: { info: 'This is used to make estimations' }
      }
    },

    mock: {
      type: 'object',
      description: 'Mock data for design mode and testing',
      properties: {
        value: 'Mock value displayed when no real data exists'
      },
      examples: {
        testData: { mock: { value: 'Rogers' } }
      }
    },

    persistence: {
      type: 'object',
      description: 'Data persistence configuration for calculated fields',
      examples: {
        windowProperty: { persistence: { winProp: 'weeksperiod' } }
      }
    }
  },

  listConfiguration: {
    description: 'Configuration options for LISTGRID controls',

    useListConfig: {
      listType: {
        description: 'Type of list data source',
        options: [
          'parentListsNameSpace - Lists child objects of current object',
          'nameSpaceLists - Lists all objects of specified namespace',
          'siloDLists - Lists objects filtered by silo value',
          'siloCLists - Lists objects with different silo filtering',
          'siloBLists - Lists objects with another silo filter type'
        ]
      },
      nameSpace: {
        description: "Object namespace to list (e.g., 'CENTRUS.CONTACT', 'CENTRUS.LOAD>>PENDING')"
      },
      primaryKey: {
        description: 'Primary key field for object identification'
      },
      siloValue: {
        description: "Value to use for silo-based filtering (often 'obId')"
      },
      forceLoad: {
        description: 'Whether to force immediate loading of list data',
        default: false
      },
      disableCard: {
        description: 'Disable card wrapper around list',
        default: false
      },
      hideHeader: {
        description: 'Hide list header/title',
        default: false
      }
    }
  },

  templateExamples: {
    basicContactForm: {
      description: 'Simple contact form with validation',
      template: [
        {
          key: 'CONTACT_HEADER_CARD',
          type: 'CARD',
          absoluteTop: '0px',
          controls: [
            {
              key: 'firstname',
              type: 'STR',
              label: 'First Name',
              colsize: 6,
              setname: true,
              validation: {
                mandatory: { message: 'First name is mandatory' }
              }
            },
            {
              key: 'email',
              type: 'STR',
              label: 'Email',
              colsize: 6,
              validation: {
                regex: {
                  pattern: '^[A-Za-z0-9_.+-]+@[A-Za-z0-9-]+\\.[A-Za-z]{2,}$',
                  message: 'Please enter a valid email'
                }
              },
              icon: 'ic:outline-email'
            }
          ]
        }
      ]
    },

    complexContractForm: {
      description: 'Advanced form with calculations, lookups, and tabs',
      template: [
        {
          key: 'HEADERCARD',
          type: 'CARD',
          absoluteTop: '0px',
          style: {
            height: '250px',
            boxShadow: '0px 4px 20px rgba(0,0,0,0.12)'
          },
          controls: [
            {
              key: 'contractname',
              type: 'STR',
              label: 'Contract Name',
              setname: true,
              colsize: 6
            },
            {
              key: 'organisationid',
              type: 'OBJLOOKUP',
              label: 'Organisation',
              colsize: 6,
              lookup: {
                nameSpace: 'CENTRUS.ORG.SUPPLIER',
                optionLabel: 'company'
              }
            },
            {
              key: 'weeklycommitment',
              type: 'NUM',
              label: 'Weekly tonnage',
              colsize: 4
            },
            {
              key: 'averagepayload',
              type: 'NUM',
              label: 'Average payload',
              colsize: 4
            },
            {
              key: 'loadsperweek',
              type: 'CALCSIMPLE',
              label: 'Loads per week est',
              colsize: 4,
              calculation: {
                expression: '${weeklycommitment}/${averagepayload}',
                decimalPlaces: 1
              },
              style: {
                backgroundColor: 'primary.main',
                backgroundColorOpacity: 0.1
              }
            }
          ]
        }
      ]
    }
  },

  aiGuidelines: {
    doNot: [
      'Invent or add any new structure, properties, or control types not present in the definitions',
      'Reply to anything that is not relevant to creation or modification of the template',
      'Make modifications if the prompt is ambiguous'
    ],
    templateCreation: [
      "Always include a unique 'key' for every control",
      "Use appropriate 'type' based on data requirements",
      "Set 'colsize' to control layout - use 12 for full width, 6 for half, etc.",
      'Group related fields using CARD containers with descriptive labels',
      'Use TABS for organizing content into logical sections',
      'Apply consistent naming conventions for keys (UPPERCASE for layout, lowercase for data)',
      'Include validation for critical fields using validation object',
      'Set setname: true for primary identifier fields',
      "Use absoluteTop: '0px' for sticky header cards",
      'Consider user experience with logical field ordering and grouping'
    ],

    bestPractices: [
      'Start with CARD containers for visual organization',
      'Use STR for most text inputs unless specific type needed',
      'Use NUM for numeric values with appropriate validation',
      'Use BOOL for yes/no or toggle options',
      'Use LOOKUP for predefined selection lists',
      'Use OBJLOOKUP for references to other system objects',
      'Use DATEPICK for date/time values',
      'Use EMAIL type for email addresses to get built-in validation',
      'Use CALCSIMPLE for calculated fields with expression syntax',
      'Group action buttons in BUTTONROW at form bottom',
      'Use LISTGRID in tabs for displaying related data',
      'Use FILE controls for document/image attachments',
      'Use ALERT for important user notifications'
    ],

    layoutStrategy: [
      'Group related fields within CARD containers',
      'Use TABS to organize content into logical sections',
      'Set autoCard: false in tabs when you want custom layout control',
      'Use ACCORDION for optional or advanced sections',
      'Place critical information in sticky cards with absoluteTop',
      'Use DIVIDER to visually separate major form sections',
      'Consider field dependencies and conditional visibility'
    ],

    validationGuidelines: [
      'Always validate mandatory fields with clear error messages',
      'Use regex validation for formatted inputs (email, phone, etc.)',
      'Set disableSave: true for critical validation failures',
      'Provide helpful validation messages to guide users',
      'Use allowEmpty: true for optional formatted fields',
      'Consider field dependencies in validation logic'
    ]
  }
}

export default templateBuilderDocumentation
