import { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { loadCurrencyInstance } from '../currency'

export const useCurrency = () => {
  const dispatch = useDispatch()
  const currencyInstance = useSelector(state => state.currency.currencyInstance)

  useEffect(() => {
    if (currencyInstance === null) {
      dispatch(loadCurrencyInstance())
    }
  }, [currencyInstance, dispatch])

  return currencyInstance
}

//USE:
// import { useCurrency } from './path-to-your-hook';

// const CurrencyComponent = () => {
//   const currencyInstance = useCurrencyInstance();
//   // Your component logic here
//   return <div>{/* Your JSX here */}</div>;
// };

// export default CurrencyComponent;
