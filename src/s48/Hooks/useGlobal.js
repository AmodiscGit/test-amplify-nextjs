import chalk from 'chalk'
import { useDispatch, useSelector, shallowEqual } from 'react-redux'
import { setGlobalSearchValue } from 'src/s48/Store/slices/global'

const log = (message, ...args) => {
  console.log(chalk.black.bgMagentaBright(`🌐 useGlobal: ${message} `), ...args)
}

export const useGlobal = () => {
  const dispatch = useDispatch()
  const globalSearchValue = useSelector(state => state?.global?.globalSearchValue || false, shallowEqual)

  const setGlobalSearch = value => {
    //log('Setting global search value:', value)
    dispatch(setGlobalSearchValue({ data: value }))
  }

  return { globalSearchValue, setGlobalSearchValue: setGlobalSearch }
}
