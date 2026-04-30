
// Extract the dependencies from the calculation and build the unique calculation string...
// store it and dont run the calc again if the string is the same...

const getValueByPath = (obj, path) => {
  //console.log(`#### getValueByPath obj`, obj, path)
  //console.log(`getValueByPath path`, path)
  const value = path.split('.').reduce((acc, part) => acc && acc[part], obj)
  // if (value) {
  //   console.log(`#### getValueByPath value ${path}`, value)
  // }
  return value
}

export const buildLogic = (logic, data) => {
  if (!data) throw new Error(`buildLogic data cannot be null`)
  const dependencies = extractDependencies(logic, data)
  //console.log(`buildLogic dependencies`, dependencies)
  return dependencies
}

const extractDependencies = (logic, dataIn) => {
  if (logic === null || typeof logic !== 'object') {
    return {};
  }

  //console.log('>>> extractDependencies data', dataIn);
  const keys = Object.keys(logic);
  let dependencies = {};

  keys.forEach(key => {
    if (key === 'var') {
      const variable = logic[key];
      // Handles cases where 'var' is used with a default, e.g., {"var" : ["name", "default"]}
      if (Array.isArray(variable)) {
        dependencies[variable[0]] = getValueByPath(dataIn, variable[0]) ?? null;  // Store the variable name as key, value fetched
      } else {
        dependencies[variable] = getValueByPath(dataIn, variable) ?? null;        // Store the variable name as key, value fetched
      }
    } else {
      // Recurse into each property if it's an object or array
      const childDependencies = extractDependencies(logic[key], dataIn);
      // Merge child dependencies into the current dependencies
      Object.assign(dependencies, childDependencies);
    }
  });

  //console.log(`dependencies`, dependencies);
  return dependencies;
}






// Re-test with your complex JSON logic
const parsedLogic = {
  "/": [
    {
      "+": [
        {
          "var": "formData.offtakegatefee"
        },
        {
          "if": [
            {
              "or": [
                {
                  "==": [
                    {
                      "var": "formData.offtakegatetax"
                    },
                    0
                  ]
                },
                {
                  "==": [
                    {
                      "var": "formData.offtakegatetax"
                    },
                    null
                  ]
                }
              ]
            },
            0,
            {
              "var": "formData.offtakegatetax"
            }
          ]
        }
      ]
    },
    {
      "if": [
        {
          "or": [
            {
              "==": [
                {
                  "var": "formData.offtakeexchrate"
                },
                0
              ]
            },
            {
              "==": [
                {
                  "var": "formData.offtakeexchrate"
                },
                null
              ]
            }
          ]
        },
        1,
        {
          "var": "formData.offtakeexchrate"
        }
      ]
    }
  ]
};
