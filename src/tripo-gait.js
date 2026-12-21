// Contact times are fractions of a complete step, measured from the
// beginning of the advancing paw cycle. Each foot has a different catch.
export function support(run,front,left){
  if(run)return [(front?.706:.023)+(left?0:.033),front?.224:.21];
  // The low-speed take spreads the four catches around the compression
  // and push poses. Overlap the catches so at least one pad bears weight.
  return [front?(left?.52:.749):(left?0:.246),front?.285:.30];
}
